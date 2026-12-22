// The Tangled Jungle: where things are, and the shape of the ground. No three.js in here, so it can
// be unit tested.
//
// It lies west of the Meadow's West Gate, in the same world as the Meadow and the swamp. From the
// gate a raised earth path runs west over the marsh and climbs into the jungle: a round clearing
// of hot green shade, with a ruined stepped temple in the middle and the jungle's great lantern,
// dark, on top. Round the edge, the games' archways; beyond them the trees are a solid wall.
//
// It blends into its neighbours: on the east its ground slopes down into the swamp's water (and
// that water is the swamp's own), reeds and dead swamp trees giving way to palms and ferns; on the
// south it rises into the bank under the Meadow's forest (meadow.js joins the two grounds).
//
// Everything here is measured from the jungle's middle, JUNGLE_O (as the Fen's things are from
// FEN_O): jungle.js draws it in a group there, and main.js converts.
import { GATE } from './zone.js';

export const JUNGLE_O = { x: -80, z: -74 };
export const R = 34; // the clearing: she can go anywhere within this of the middle
export const WATER_FLOOR = -2.0; // the bottom of the marsh, where the ground runs down into the swamp's water
const BASE = 0.8; // the clearing's ground, about

/** The West Gate's path (meadow.js has the same numbers): from the gate, west to the jungle. */
export const WEST_PATH_Z = GATE.z - 4.4;
export const PATH_HALF = 1.35;
/** Where the Meadow's raised path ends and the jungle's begins (main.js: walking west past it, she is in the jungle). */
export const SEAM_X = -38.5;
/** The jungle's path, in the world: on from the end of the Meadow's, over the marsh and into the clearing. */
export const PATH = [[SEAM_X, WEST_PATH_Z], [-46, -42], [-54, -48], [-63, -56]];
const local = ([x, z]) => [x - JUNGLE_O.x, z - JUNGLE_O.z];
export const PATH_LOCAL = PATH.map(local);

/** The temple in the middle: square tiers, a stair up the east face, the great lantern on top. */
export const TEMPLE = { x: -4, z: -4, tiers: [15, 12, 9, 6], rise: 1.1, stair: 2.6 };
export const TEMPLE_TOP = TEMPLE.tiers.length * TEMPLE.rise; // above the ground there

/** The games' archways, round the edge (local). Not built yet: their ways in are overgrown. */
export const JUNGLE_GAMES = [
  { id: 'canopy', name: 'The Canopy Walk', ...edge(-92) },
  { id: 'temple', name: 'The Lost Temple', ...edge(178) },
  { id: 'vines', name: 'The Vine Swing', ...edge(128) },
].map((g) => ({ ...g, ready: true }));
function edge(deg) {
  const a = (deg * Math.PI) / 180, r = R - 0.6;
  return { x: +(Math.cos(a) * r).toFixed(2), z: +(Math.sin(a) * r).toFixed(2) };
}

/** Where she arrives (local), just inside the clearing on the path, facing the temple. */
export const ARRIVE = (() => {
  const [x, z] = PATH_LOCAL[PATH_LOCAL.length - 1];
  return { x, z, heading: Math.atan2(TEMPLE.x - x, TEMPLE.z - z) };
})();

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How far (x, z) is from a polyline, and the nearest point on it and how far along (0 to 1). */
export function nearLine(pts, x, z) {
  let best = { d: Infinity, x: 0, z: 0, t: 0 }, total = 0, run = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (len * len))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, x: px, z: pz, t: (run + t * len) / total };
    run += len;
  }
  return best;
}

/** The clearing's own rolling ground, before the edges (local). Level round the temple and the archways. */
function inner(x, z) {
  let h = BASE + 0.32 * Math.sin(x * 0.17) * Math.cos(z * 0.13) + 0.2 * Math.sin(x * 0.31 + 1) * Math.sin(z * 0.27 + 2);
  const flat = (cx, cz, r0, r1) => { const k = smooth(r1, r0, Math.hypot(x - cx, z - cz)); h += (BASE - h) * k; };
  flat(TEMPLE.x, TEMPLE.z, 9, 13);
  for (const g of JUNGLE_GAMES) flat(g.x, g.z, 3, 6);
  return h;
}

/**
 * The jungle's ground at (x, z) in the WORLD. Within the clearing, gently rolling; out past its
 * edge it climbs into wooded hills, except to the east, where it runs down into the swamp's water;
 * and the path is a raised bank across that marsh. meadow.js takes the higher of this and the
 * swamp's (or the strip's) ground, and blends it into the Meadow's bank in the south.
 */
export function jungleGround(wx, wz) {
  const x = wx - JUNGLE_O.x, z = wz - JUNGLE_O.z, d = Math.hypot(x, z);
  let h = inner(x, z);
  const out = Math.max(0, d - R);
  if (out > 0) {
    // Which way is wet: towards the swamp and the strip of water, to the east.
    const a = Math.atan2(z, x), wet = smooth(0.3, 0.75, Math.cos(a - 0.1));
    h += out * (0.34 * (1 - wet) - 0.5 * wet);
  }
  h = Math.min(9, Math.max(WATER_FLOOR, h));
  // The path: a bank of earth over the marsh, rising from the Meadow's path to the clearing.
  const p = nearLine(PATH, wx, wz);
  const top = 0.45 + (BASE - 0.45) * smooth(0.55, 1, p.t);
  // (and where the clearing's ground rolls higher than it, the path cuts through it, with gentle sides)
  if (p.d < PATH_HALF + 6) {
    const side = Math.max(h, top - Math.max(0, p.d - PATH_HALF - 0.5) * 1.1);
    h = top + (side - top) * smooth(PATH_HALF + 0.3, PATH_HALF + 3, p.d);
  }
  return h;
}

/** Ground in the jungle's own measurements (local): for drawing and for tests. */
export const groundLocal = (x, z) => jungleGround(x + JUNGLE_O.x, z + JUNGLE_O.z);

/** The temple's solids (local): its tiers and its stair. Each tier is a box from deep down to its top. */
export function templeSolids(y0) {
  const s = [], { x, z, tiers, rise, stair } = TEMPLE;
  tiers.forEach((w, i) => s.push({ kind: 'box', min: [x - w / 2, y0 - 3, z - w / 2], max: [x + w / 2, y0 + (i + 1) * rise, z + w / 2], look: 'tier' }));
  // The stair: up the east face, steps a quarter of a tier high, each a box down to the ground.
  // (each a little above a quarter, so no step's top lies level with a tier's and flickers; the last one meets the top)
  const steps = tiers.length * 4, out = 1.2, run = (tiers[0] / 2 + out - tiers[tiers.length - 1] / 2) / steps;
  for (let k = 0; k < steps; k++) {
    const top = y0 + ((k + 1) * rise) / 4 + (k === steps - 1 ? 0 : 0.04), front = x + tiers[0] / 2 + out - k * run;
    s.push({ kind: 'box', min: [front - run, y0 - 3, z - stair / 2], max: [front, top, z + stair / 2], look: 'step' });
  }
  return s;
}

/** Flame coins (local): round the clearing, two up on the temple, one on each side of the path. */
export const JUNGLE_COINS = [
  [16, 15], [9, 21], [-2, 24], [-12, 20], [-22, 12], [-26, 2], [-24, -10], [-17, -20],
  [-6, -26], [6, -24], [16, -18], [24, -8], [26, 4],
].map(([x, z], i) => ({ id: i, x, z, y: groundLocal(x, z) + 0.9 }))
  .concat([
    { id: 13, x: TEMPLE.x - 1.9, z: TEMPLE.z, top: true }, // (beside the great lantern, on the side away from the stair)
    { id: 14, x: TEMPLE.x - 5.2, z: TEMPLE.z + 5.2, tier: 1 },
    { id: 15, x: TEMPLE.x + 5.2, z: TEMPLE.z - 5.2, tier: 1 },
  ].map((c) => ({ ...c, y: groundLocal(TEMPLE.x, TEMPLE.z) + (c.top ? TEMPLE_TOP + 0.9 : (c.tier + 1) * TEMPLE.rise + 0.9) })));

/**
 * The edge is a wall: she may be anywhere in the clearing, or on the path in from the gate, or on
 * a path out (`exits`, from outlands.js: those whose gates are open) up to a little way past the
 * edge. If `p` (WORLD) has gone outside all of them, she is put back on the nearest edge, keeping
 * the part of her speed that runs along it, so she slides. Says whether it stopped her.
 */
export function keepInJungle(p, v, exits = []) {
  const x = p.x - JUNGLE_O.x, z = p.z - JUNGLE_O.z, d = Math.hypot(x, z);
  if (d <= R) return false;
  // How far outside each place she is, and the nearest point on its edge.
  let best = { out: d - R, nx: x / d, nz: z / d, tx: JUNGLE_O.x + (x / d) * R, tz: JUNGLE_O.z + (z / d) * R };
  const tryPath = (pts, half, ok) => {
    if (!ok) return false;
    const n = nearLine(pts, p.x, p.z);
    if (n.d <= half) return true;
    if (n.d - half < best.out) {
      const nx = (p.x - n.x) / n.d, nz = (p.z - n.z) / n.d;
      best = { out: n.d - half, nx, nz, tx: n.x + nx * half, tz: n.z + nz * half };
    }
    return false;
  };
  if (tryPath(PATH, PATH_HALF, p.x <= SEAM_X + 1)) return false;
  for (const e of exits) if (tryPath(e.pts, e.half, d <= R + 4)) return false;
  p.x = best.tx;
  p.z = best.tz;
  const outV = v.x * best.nx + v.z * best.nz;
  if (outV > 0) { v.x -= outV * best.nx; v.z -= outV * best.nz; }
  return true;
}

/** Is (x, z) in the WORLD on the jungle's land, within `margin` of its clearing? (Other places keep their trees out.) */
export const inJungle = (x, z, margin = 0) => Math.hypot(x - JUNGLE_O.x, z - JUNGLE_O.z) < R + margin;
