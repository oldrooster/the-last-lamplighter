// The lands of the far north, past the canyon: the Mountains, the Snowfields and the Volcano. Each
// is a round high basin ringed by cliffs (as the Gloomwood is ringed by trees), its way in and out
// cut through them. In the middle stands a tor of rock with a stair of boulders up its side, and the
// land's dark great lantern on top. No three.js in here, so it can be unit tested.
//
// Everything in a land is measured from its middle, O: highland.js draws it in a group there.
import { LINKS, keepInLand, landEdge, smooth, MOUNTAIN_O, MOUNTAIN_R, MOUNTAIN_BASE, SNOW_O, SNOW_R, SNOW_BASE, VOLCANO_O, VOLCANO_R, VOLCANO_BASE } from './outlands.js';

const local = (O, [x, z]) => ({ x: x - O.x, z: z - O.z });

/**
 * One land: `O` its middle, `R` how far she may walk from it, `BASE` the height of its floor, `path`
 * the way in, `onward` the way on (if any). `tor` the rock in the middle; `steps` the boulders up its
 * side ([direction, top above the floor]); `games` the archways round the edge ([id, name, degrees]).
 */
function makeLand({ id, O, R, BASE, path, onward = null, tor, steps, games, ready, coins, roll = 0.4, rocks = [] }) {
  const TOR_TOP = BASE + tor.h;
  const GAMES = games.map(([gid, name, deg]) => ({ id: gid, name, ...landEdge(R, deg), ready: ready.has(gid) }));
  const end = local(O, path.pts[path.pts.length - 1]);
  const ARRIVE = { ...end, heading: Math.atan2(tor.x - end.x, tor.z - end.z) };
  const ONWARD_START = onward ? local(O, onward.pts[0]) : null;
  const ROCKS = rocks.map(([x, z, r]) => ({ x, z, r }));

  /** The basin's own ground (local): gently rolling, flat where things stand, rising into the cliffs. */
  function groundLocal(x, z) {
    let h = BASE + roll * Math.sin(x * 0.15 + 1) * Math.cos(z * 0.13) + roll * 0.7 * Math.sin(x * 0.29 + 2) * Math.sin(z * 0.23);
    const flat = (cx, cz, r0, r1) => { const k = smooth(r1, r0, Math.hypot(x - cx, z - cz)); h += (BASE - h) * k; };
    flat(tor.x, tor.z, tor.r + 3, tor.r + 6);
    for (const g of GAMES) flat(g.x, g.z, 3, 6);
    flat(ARRIVE.x, ARRIVE.z, 3, 7);
    if (ONWARD_START) flat(ONWARD_START.x, ONWARD_START.z, 3, 6);
    const out = Math.max(0, Math.hypot(x, z) - R);
    return h + Math.min(10, out * 0.8); // up into the cliffs
  }
  const cover = (wx, wz) => smooth(R + 16, R + 12, Math.hypot(wx - O.x, wz - O.z));
  /** The world's ground `under` at (x, z), with the basin's laid over it. */
  function blend(wx, wz, under) {
    if (Math.abs(wx - O.x) > R + 16 || Math.abs(wz - O.z) > R + 16) return under;
    const k = cover(wx, wz);
    return k > 0 ? under + (groundLocal(wx - O.x, wz - O.z) - under) * k : under;
  }
  /** The tor and its stair of boulders (local). */
  function torSolids() {
    const s = [{ kind: 'cyl', x: tor.x, z: tor.z, r: tor.r, bottom: BASE - 3, top: TOR_TOP, look: 'mesa' }];
    for (const [a, top] of steps) s.push({ kind: 'box', min: [-0.9, BASE - 1.5, tor.r - 0.4], max: [0.9, BASE + top, tor.r + 1.7], o: [tor.x, tor.z], yaw: Math.PI / 2 - a, look: 'step' });
    return s;
  }
  const step = ([a, top]) => { const r = tor.r + 0.8; return { x: tor.x + Math.cos(a) * r, z: tor.z + Math.sin(a) * r, y: BASE + top + 0.9 }; };
  const COINS = [
    step(steps[1]), step(steps[steps.length - 1]), { x: tor.x - 1.5, z: tor.z + 1, y: TOR_TOP + 0.9 },
    ...coins.map(([x, z]) => ({ x, z, y: groundLocal(x, z) + 0.9 })),
  ].map((c, i) => ({ id: i, ...c }));
  const keepIn = (p, v, more = []) => keepInLand(O, R, [path, ...more], p, v);
  return { id, O, R, BASE, PATH: path, ONWARD: onward, ONWARD_START, TOR: tor, TOR_TOP, STEPS: steps, GAMES, ARRIVE, COINS, ROCKS, groundLocal, blend, torSolids, keepIn };
}

const STAIR = (a0, turn) => [0, 1, 2, 3, 4].map((k) => [a0 + k * turn, 0.78 * (k + 1)]); // (the last just under the top, so their tops never lie level)

/** The Mountains: a high grey basin under snowy peaks, pines along its edge, a cold wind always blowing. */
export const MOUNTAIN = makeLand({
  id: 'mountain', O: MOUNTAIN_O, R: MOUNTAIN_R, BASE: MOUNTAIN_BASE, path: LINKS.mountain, onward: LINKS.snow,
  tor: { x: 1, z: -1, r: 3.8, h: 4.0 }, steps: STAIR(1.2, -0.5),
  games: [['goat', 'The Goat Path', 165], ['rockslide', 'The Rockslide', -150], ['ridge', 'The Windy Ridge', 15]],
  ready: new Set(['goat', 'rockslide', 'ridge']),
  coins: [[9, 8], [-9, 11], [17, -6], [-14, 20], [6, -16], [22, 12], [-22, 4], [13, 3], [-5, -12], [-1, 16], [-17, -12], [19, -17]],
  rocks: [[14, -12, 1.6], [-16, -16, 1.9], [-19, 13, 1.5], [11, 19, 1.4], [-7, -23, 1.3], [-25, -3, 1.6], [24, 4, 1.2]],
  roll: 0.5,
});

/** The Snowfields: a white bowl high above the world, deep in snow, ice on its pools. */
export const SNOW = makeLand({
  id: 'snow', O: SNOW_O, R: SNOW_R, BASE: SNOW_BASE, path: LINKS.snow, onward: LINKS.volcano,
  tor: { x: -1, z: 0, r: 3.8, h: 4.0 }, steps: STAIR(1.3, -0.5),
  games: [['sled', 'The Sled Run', 170], ['lake', 'The Frozen Lake', -155], ['icefall', 'The Frozen Falls', 10]],
  ready: new Set(['sled', 'lake', 'icefall']),
  coins: [[8, 9], [-10, 10], [16, -7], [-13, 21], [7, -15], [21, 13], [-21, 5], [12, 2], [-6, -13], [0, 17], [-18, -11], [18, -18]],
  rocks: [[15, -11, 1.5], [-15, -17, 1.8], [-20, 12, 1.4], [12, 18, 1.3], [-24, -4, 1.5], [23, 5, 1.2]],
  roll: 0.6,
});

/** The Volcano: the last land, at the top of the world. Black rock, warm ground, and the fog pouring out of the north. */
export const VOLCANO = makeLand({
  id: 'volcano', O: VOLCANO_O, R: VOLCANO_R, BASE: VOLCANO_BASE, path: LINKS.volcano,
  tor: { x: 0, z: -6, r: 4.4, h: 4.0 }, steps: STAIR(1.4, -0.45),
  games: [['lava', 'The Rising Lava', 165], ['cinders', 'The Cinder Crossing', -150], ['fogwind', 'The Fog Wind', 15]],
  ready: new Set(['lava', 'cinders', 'fogwind']),
  coins: [[8, 9], [-10, 8], [16, -4], [-14, 18], [12, 16], [-20, 2], [20, 8], [-6, 20], [2, 12], [-16, -8], [16, -14], [-2, -20]],
  rocks: [[15, 3, 1.4], [-15, -2, 1.7], [-10, 14, 1.3], [9, 21, 1.2], [-22, -12, 1.5], [21, -9, 1.3]],
  roll: 0.3,
});

export const HIGHLANDS = { mountain: MOUNTAIN, snow: SNOW, volcano: VOLCANO };
/** All three laid over the world's ground. */
export const highBlend = (x, z, h) => VOLCANO.blend(x, z, SNOW.blend(x, z, MOUNTAIN.blend(x, z, h)));
