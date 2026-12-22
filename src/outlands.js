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
  // The gate: the point along the path where it is JUNGLE_R - 0.5 from the jungle's middle.
  let gate;
  for (let s = 0; s <= total && !gate; s += 0.05) {
    const [x, z] = along(all, s);
    if (Math.hypot(x - JUNGLE_O.x, z - JUNGLE_O.z) >= JUNGLE_R - 0.5) gate = { x, z, yaw: Math.atan2(JUNGLE_O.x - x, JUNGLE_O.z - z) };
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

export const EXITS = {
  falls: exit('falls', 95, [[-83.6, -36], [-86.6, -30], [-91, -26.5], [-98, -19]], FALLS_BASE),
  badlands: exit('badlands', -125, [[-102, -107.5], [-106.5, -114], [-110.5, -120], [-117, -130]], BAD_BASE),
};

/**
 * Cuts each path into the ground `h` at (x, z) (world): level across, rising along it, with banks
 * that slope up into the hills (or down, where it runs on a bank).
 */
export function carveExits(x, z, h) {
  if (x > -76) return h;
  for (const p of Object.values(EXITS)) {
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
export function keepInLand(o, r, path, p, v) {
  const x = p.x - o.x, z = p.z - o.z, d = Math.hypot(x, z);
  if (d <= r) return false;
  const n = nearLine(path.pts, p.x, p.z);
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
