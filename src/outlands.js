// The lands beyond the jungle, and the two paths out to them. No three.js in here, so it can be
// unit tested.
//
// Two ways lead out of the jungle's clearing, each through a gate with an ember bowl:
//   - south, a path climbs a rocky gorge up to the Misty Falls: a high basin behind the Meadow's
//     waterfall, where the river that feeds it begins, pouring off a great cliff into a pool;
//   - north-west, a dry canyon runs out to the Badlands: red rock, mesas and dust.
// Each land is a round basin she may walk anywhere in (within R of its middle), and its path. The
// ground along each path is cut into the hills (carveExits), and each land's own ground is laid
// over the world's where it lies (fallsWorld.js and badlandsWorld.js).
import { JUNGLE_O, R as JUNGLE_R, nearLine, jungleGround } from './jungleWorld.js';

export const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export const FALLS_O = { x: -108, z: 2 }, FALLS_R = 27, FALLS_BASE = 11;
export const BAD_O = { x: -130, z: -152 }, BAD_R = 30, BAD_BASE = 3;
export const PATH_HALF = 1.35;
/** How far past a land's edge its gates on stand: back in the gap in its ring of cliffs (or trees), not out in the open in front of it. */
export const GATE_BACK = 2.6;
// And on from the Badlands, through a gate on its edge, down into the Echoing Canyon; and on from
// the canyon, through another, up into the Gloomwood: a dark forest.
export const CANYON_O = { x: -181, z: -88 }, CANYON_R = 30, CANYON_BASE = 0;
export const FOREST_O = { x: -266, z: -119 }, FOREST_R = 30, FOREST_BASE = 6;
// And north from the canyon, towards where the fog comes from: up into the Mountains, higher into
// the Snowfields, and last of all the Volcano.
export const MOUNTAIN_O = { x: -225, z: -200 }, MOUNTAIN_R = 30, MOUNTAIN_BASE = 12;
export const SNOW_O = { x: -232, z: -300 }, SNOW_R = 30, SNOW_BASE = 20;
export const VOLCANO_O = { x: -215, z: -402 }, VOLCANO_R = 30, VOLCANO_BASE = 26;
/**
 * Where each northern land's ground is drawn (world x0, x1, z0, z1): edge to edge with the next, so
 * there's no gap along the ways between them. NECK fills in the ground between the canyon's rim,
 * the Gloomwood's and the Badlands', where the way up to the Mountains starts.
 */
export const MOUNTAIN_NECK = [-213, -190.5, -153, -133];
export const HIGH_GROUND = {
  mountain: [-292, -160, -253, -153], // (wide: from the cliff tops and the ways in, ground as far as the eye goes)
  snow: [-300, -164, -355, -253],
  volcano: [-284, -146, -470, -355],
};
export const BAD_GROUND = [-190.5, -85.5, -210.25, -118]; // (the Badlands' own, for the lands beside it to sit under)

/** The point `d` from the jungle's middle, in direction `deg` (world). */
const fromJungle = (deg, d) => { const a = (deg * Math.PI) / 180; return [JUNGLE_O.x + Math.cos(a) * d, JUNGLE_O.z + Math.sin(a) * d]; };

/**
 * A path out of the jungle: from just inside its clearing (direction `deg`) through `pts` (world)
 * to a land whose ground there is `to` high. It rises smoothly all the way. The gate stands where
 * it leaves the clearing, its bowl on the jungle's side.
 */
function exit(id, deg, pts, to) {
  const all = [fromJungle(deg, JUNGLE_R - 2), ...pts], from = jungleGround(...all[0]);
  let total = 0;
  for (let i = 1; i < all.length; i++) total += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
  // The gate: the point along the path where it is JUNGLE_R + GATE_BACK from the jungle's middle:
  // set back into the gap in the trees, so there's no walking round behind it.
  let gate;
  for (let s = 0; s <= total && !gate; s += 0.05) {
    const [x, z] = along(all, s);
    if (Math.hypot(x - JUNGLE_O.x, z - JUNGLE_O.z) >= JUNGLE_R + GATE_BACK) gate = { x, z, yaw: Math.atan2(JUNGLE_O.x - x, JUNGLE_O.z - z) };
  }
  return { id, pts: all, from, to, half: PATH_HALF, gate, length: total, top: (t) => from + (to - from) * (0.35 * t + 0.65 * smooth(0, 1, t)) };
}
/** The point `s` metres along a polyline. */
export function along(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], len = Math.hypot(bx - ax, bz - az);
    if (s <= len || i === pts.length - 1) { const k = Math.min(1, s / len); return [ax + (bx - ax) * k, az + (bz - az) * k]; }
    s -= len;
  }
  return pts[pts.length - 1];
}

/**
 * A path on from one land to the next: from just inside land `o` (radius `r`, ground `base`), in
 * direction `deg`, through `pts` (world), to ground `to`. The gate stands where it leaves the
 * first land, its bowl on that land's side.
 */
function link(id, o, r, base, deg, pts, to) {
  const a = (deg * Math.PI) / 180, all = [[o.x + Math.cos(a) * (r - 2), o.z + Math.sin(a) * (r - 2)], ...pts];
  let total = 0;
  for (let i = 1; i < all.length; i++) total += Math.hypot(all[i][0] - all[i - 1][0], all[i][1] - all[i - 1][1]);
  let gate;
  for (let s = 0; s <= total && !gate; s += 0.05) {
    const [x, z] = along(all, s);
    if (Math.hypot(x - o.x, z - o.z) >= r + GATE_BACK) gate = { x, z, yaw: Math.atan2(o.x - x, o.z - z) };
  }
  return { id, pts: all, from: base, to, half: PATH_HALF, gate, length: total, deg, top: (t) => base + (to - base) * (0.35 * t + 0.65 * smooth(0, 1, t)) };
}

export const EXITS = {
  falls: exit('falls', 95, [[-83.6, -36], [-86.6, -30], [-91, -26.5], [-98, -19]], FALLS_BASE),
  badlands: exit('badlands', -125, [[-102, -107.5], [-106.5, -114], [-110.5, -120], [-117, -130]], BAD_BASE),
};

/** The paths on from land to land: down from the Badlands into the canyon, and up out of it into the Gloomwood. */
export const LINKS = {
  canyon: link('canyon', BAD_O, BAD_R, BAD_BASE, 128, [[-151, -124.5], [-154.5, -121], [-157.5, -116.5], [-161, -112.5], [-165.6, -107.7]], CANYON_BASE),
  mountain: link('mountain', CANYON_O, CANYON_R, CANYON_BASE, -130, [[-205, -118], [-209, -128], [-212.5, -139], [-215.5, -150], [-218.5, -161], [-221, -170.5]], MOUNTAIN_BASE),
  snow: link('snow', MOUNTAIN_O, MOUNTAIN_R, MOUNTAIN_BASE, -95, [[-226, -238], [-224, -248], [-227, -258], [-230.5, -270.5]], SNOW_BASE),
  volcano: link('volcano', SNOW_O, SNOW_R, SNOW_BASE, -80, [[-226.5, -338], [-223, -348], [-221.5, -360], [-218, -372.5]], VOLCANO_BASE),
  forest: link('forest', CANYON_O, CANYON_R, CANYON_BASE, 200, [[-210, -98.5], [-215, -101.5], [-221, -102.5], [-227, -105.5], [-233, -107.5], [-238, -109], [-242.5, -110.4]], FOREST_BASE),
};
const ALL_PATHS = [...Object.values(EXITS), ...Object.values(LINKS)];

/**
 * Cuts each path into the ground `h` at (x, z) (world): level across, rising along it, with banks
 * that slope up into the hills (or down, where it runs on a bank).
 */
export function carveExits(x, z, h) {
  if (x > -76) return h;
  for (const p of ALL_PATHS) {
    const n = nearLine(p.pts, x, z);
    if (n.d >= p.half + 9) continue;
    const top = p.top(n.t), side = Math.max(h, top - Math.max(0, n.d - p.half - 0.5) * 1.1);
    h = top + (side - top) * smooth(p.half + 0.4, p.half + 7, n.d);
  }
  return h;
}

/** Is (x, z) (world) on this path? */
export const onPath = (p, x, z, margin = 0) => nearLine(p.pts, x, z).d <= p.half + margin;
/** How far (x, z) (world) is from the jungle's middle. */
export const fromJungleMiddle = (x, z) => Math.hypot(x - JUNGLE_O.x, z - JUNGLE_O.z);
/** Walking out along a path, she is in its land once she is this far from the jungle's middle (and back in the jungle once nearer than BACK). */
export const OUT = JUNGLE_R + 3, BACK = JUNGLE_R + 2;

/**
 * Keeps `p` (world) inside a land: anywhere within `r` of its middle `o`, or on its path. If she
 * has gone outside both, she is put back on the nearer edge and keeps only the part of her speed
 * `v` that runs along it, so she slides. Says whether it stopped her.
 */
export function keepInLand(o, r, paths, p, v) {
  const x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z);
  if (d <= r) return false;
  // (the nearest of its paths: the one in, and any open on to the next land)
  let n = null, path = null;
  for (const q of [].concat(paths)) { const m = nearLine(q.pts, p.x, p.z); if (!n || m.d - q.half < n.d - path.half) { n = m; path = q; } }
  if (n.d <= path.half) return false;
  let nx, nz, tx, tz;
  if (d - r < n.d - path.half) { nx = x / d; nz = z / d; tx = o.x + nx * r; tz = o.z + nz * r; }
  else { nx = (p.x - n.x) / n.d; nz = (p.z - n.z) / n.d; tx = n.x + nx * path.half; tz = n.z + nz * path.half; }
  p.x = tx;
  p.z = tz;
  const outV = v.x * nx + v.z * nz;
  if (outV > 0) { v.x -= outV * nx; v.z -= outV * nz; }
  return true;
}

/** A point just inside a land's edge, in direction `deg` (local to its middle): where the archways go. */
export function landEdge(r, deg) {
  const a = (deg * Math.PI) / 180, d = r - 0.6;
  return { x: +(Math.cos(a) * d).toFixed(2), z: +(Math.sin(a) * d).toFixed(2) };
}
