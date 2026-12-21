// Where Wren can go in the Meadow. No three.js in here, so it can be unit tested.
//
// The Meadow is closed in by nature: thick forest to the west, tall cliffs from the
// east round to behind the cottage in the south, and the stone wall with its gate in
// the north. At first the fog sits well inside all that, leaving room only to reach
// each game's archway. Finishing a game lights its lantern, and the fog rolls back
// from that side. Finish all three and the fog lifts from the Meadow completely.

export const GATE = { x: 0, z: -34 };

/** How far out the land goes, by direction (degrees, 0 = east, 90 = south): [angle, distance]. */
const NATURAL = [
  [-180, 38], [-150, 41], [-125, 46], [-90, 48], [-50, 46], [0, 46],
  [40, 40], [90, 36], [130, 39], [150, 38.5], [180, 38],
];
export const ARCH_IN = 0.5; // how far inside the edge an archway stands

/**
 * The games in the Meadow. The wood's and the cave's
 * archways stand right on the edge of the land, so Wren can't walk round behind them.
 */
export const GAMES = [
  { id: 'wood', name: 'The Whispering Wood', ...atEdge(-35, -5), ready: true },
  { id: 'cave', name: 'The Rumbling Cave', ...atEdge(-28, 22), ready: true },
  { id: 'mill', name: 'The Old Mill', x: 31, z: 3, ready: true },
];
/** Cliffs run from here to here (degrees); the rest of the edge is forest. */
export const CLIFFS = [-45, 150];

export const FOG_BASE = 33; // how far the fog lets her go before any game is finished
const RANGE = 80; // how far a lit lantern pushes the fog back

/** The point in the direction of (x, z) just inside the edge of the land (where the archways go). */
function atEdge(x, z) {
  const a = Math.atan2(z, x), r = naturalEdge(a * 180 / Math.PI) - ARCH_IN;
  return { x: +(Math.cos(a) * r).toFixed(2), z: +(Math.sin(a) * r).toFixed(2) };
}

export const angleOf = (x, z) => Math.atan2(z, x) * 180 / Math.PI;
const wrap = (d) => ((d + 540) % 360) - 180;

/** How far out the cliffs or trees are, in direction `a` (degrees). */
export function naturalEdge(a) {
  for (let i = 0; i < NATURAL.length - 1; i++) {
    const [a0, r0] = NATURAL[i], [a1, r1] = NATURAL[i + 1];
    if (a >= a0 && a <= a1) return r0 + (r1 - r0) * (a - a0) / (a1 - a0);
  }
  return NATURAL[0][1];
}

/** How far out the fog is in direction `a`. `done` is the set of games finished. Infinity once it has lifted. */
export function fogEdge(a, done) {
  if (fogLifted(done)) return Infinity;
  let r = FOG_BASE;
  const lobe = (x, z, reach, width) => {
    const d = wrap(a - angleOf(x, z));
    r = Math.max(r, FOG_BASE + (reach - FOG_BASE) * Math.exp(-((d / width) ** 2)));
  };
  lobe(GATE.x, GATE.z, 40, 26);
  for (const g of GAMES) {
    if (done.has(g.id)) lobe(g.x, g.z, RANGE, 34);
    else lobe(g.x, g.z, Math.hypot(g.x, g.z) + 4.5, 13); // always room to reach the archway
  }
  return r;
}

export const fogLifted = (done) => GAMES.every((g) => done.has(g.id));

/** How far out from the middle Wren can go at (x, z): the fog or the land's edge, whichever is nearer. */
export const limitAt = (x, z, done) => Math.min(fogEdge(angleOf(x, z), done), naturalEdge(angleOf(x, z)));

/**
 * The edge is a wall: if `p` has gone past it, put her back on it, and keep only the part of
 * her speed `v` that runs along it, so she slides instead of sticking. Says what stopped her.
 */
export function keepInside(p, v, done) {
  const stop = blockedAt(p.x, p.z, done);
  if (!stop) return null;
  const r = Math.hypot(p.x, p.z), nx = p.x / r, nz = p.z / r, lim = limitAt(p.x, p.z, done) - 0.01;
  p.x = nx * lim;
  p.z = nz * lim;
  const out = v.x * nx + v.z * nz;
  if (out > 0) { v.x -= out * nx; v.z -= out * nz; }
  return stop;
}

/** What stops Wren at (x, z): null if nothing, else 'fog', 'cliff' or 'trees'. */
export function blockedAt(x, z, done) {
  const a = angleOf(x, z), r = Math.hypot(x, z), fog = fogEdge(a, done), land = naturalEdge(a);
  if (r < Math.min(fog, land)) return null;
  if (fog <= land) return 'fog';
  return a > CLIFFS[0] && a < CLIFFS[1] ? 'cliff' : 'trees';
}

/** The games finished in a save. */
export const gamesDone = (save) => new Set(GAMES.filter((g) => save.embers[g.id]?.finish).map((g) => g.id));
