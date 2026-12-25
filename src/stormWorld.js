// The Badlands' third game: The Dust Storm. A dust storm has come down on the flats east of the
// mesa. Wren crosses them, lighting the old beacons one after another, to the lantern at the far
// side. The dust is thick: she can only see a little way. Every so often the wind moans and the
// dust thickens, and then a gust comes, hard enough to blow her off her feet and away across the
// flats, into the cactus. Behind a big rock (on the side away from the wind) she's out of it.
//
// Everything here is plain numbers (no three.js), so it can be tested. Distances are metres, from
// where she starts; north is -z, and the wind blows from the east (+x) towards the west.
import { spiralStair } from './stair.js';

export const BEACON = { r: 0.5, top: 1.2, reach: 2.2 }; // (its stone base, and how near lights it)

/** One storm: its way across, beacons, rocks, wind and so on (`cfg`); everything about it, worked out. */
export function makeStorm(cfg) {
  const PAR_TIME = cfg.par;
  const START = cfg.start;

/** The way across: a winding line from the start, past each beacon, to the lantern. */
  const ROUTE = cfg.route;
/** How far either side of the way she can wander, before the walls of the gully. */
  const HALF = cfg.half;

/** The beacons, in order: each one lit is where she comes back to. */
  const BEACONS = cfg.beacons.map(([x, z], i) => ({ x, z, i }));
/** The lantern at the far side: lit once every beacon is. */
  const LANTERN = cfg.lantern;

/** The wind: from the east, blowing west. A calm, then a moan and thickening dust, then a gust. */
  const WIND = cfg.wind;
/** How the wind is at time t: warn 0..1 as the gust gathers, blow 0..1 while it blows. */
  function gustAt(t) {
  const k = ((t % WIND.period) + WIND.period) % WIND.period;
  if (k < WIND.calm) return { warn: 0, blow: 0 };
  if (k < WIND.calm + WIND.warn) return { warn: (k - WIND.calm) / WIND.warn, blow: 0 };
  const b = (k - WIND.calm - WIND.warn) / WIND.blow; // (rises fast, eases off at the end)
  return { warn: 1, blow: Math.min(1, b * 5, (1 - b) * 3) };
}

/** Big rocks: shelter on their downwind (west) side. Each a squat stack, `r` round and `top` high. */
  const ROCKS = cfg.rocks.map(([x, z, r], i) => ({ x, z, r, top: 2.1 + (i % 3) * 0.35 }));
/** The secret: up a spiral stair of rock out in the dust, off the way (STAIR, below); its column. */
  const STACK = cfg.stack;

/** Cactus: thickets of it, mostly to the west, downwind, where a gust would blow her. They prick. */
  const CACTI = (() => {
  const out = [];
  let s = cfg.seed ?? 7;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1];
    for (let k = 0; k < 4; k++) {
      const t = rand(), x0 = ax + (bx - ax) * t, z0 = az + (bz - az) * t;
      const west = rand() < 0.8, off = (west ? -1 : 1) * (5.5 + rand() * 9), jig = (rand() - 0.5) * 4;
      const x = cfg.across ? x0 + off * (cfg.across(i) ?? 1) : x0 + off, z = z0 + jig; // (the Fog Wind: either side of the way, as `across` says)
      if (ROCKS.some((r) => Math.hypot(r.x - x, r.z - z) < r.r + 1.5) || Math.hypot(STACK.x - x, STACK.z - z) < STACK.clear + 1.5) continue;
      if (BEACONS.some((b) => Math.hypot(b.x - x, b.z - z) < 4) || nearRoute(x, z).d < 4) continue;
      if (out.some((c) => Math.hypot(c.x - x, c.z - z) < 1.6)) continue;
      out.push({ x, z, r: 0.42, top: 2.2 });
    }
  }
  return out;
})();
  const PRICK = 0.75; // nearer than this to a cactus's side, and it pricks her

/** The coins: along the way, some out in the open, some tucked in behind rocks. */
  const COINS = (() => {
  const out = [];
  for (let i = 1; i < ROUTE.length - 1; i++) {
    const [ax, az] = ROUTE[i], [bx, bz] = ROUTE[i + 1];
    for (const t of [0.25, 0.5, 0.75]) out.push({ x: ax + (bx - ax) * t, y: 1, z: az + (bz - az) * t });
  }
  for (const r of ROCKS.filter((_, i) => i % 2)) out.push({ x: r.x - r.r - 1, y: 1, z: r.z });
  return out.filter((c) => !CACTI.some((k) => Math.hypot(k.x - c.x, k.z - c.z) < 1.5) && !ROCKS.some((r) => Math.hypot(r.x - c.x, r.z - c.z) < r.r + 0.6));
})();

/** The nearest point of the way to (x, z), and how far. */
  function nearRoute(x, z) {
  let best = { d: Infinity, x: 0, z: 0, i: 0 };
  for (let i = 1; i < ROUTE.length; i++) {
    const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(x - px, z - pz);
    if (d < best.d) best = { d, x: px, z: pz, i: i - 1 + t };
  }
  return best;
}

/** The ground: dusty flats in gentle ripples (dunes), rising into the walls of the gully at the sides. */
/** The secret's stair: four ledges spiralling up round the column, each a double jump; the ember on the top. */
  const STAIR = spiralStair({ x: STACK.x, z: STACK.z, y: groundAt(STACK.x, STACK.z), start: Math.PI * 0.5 });
  const SECRET = STAIR.secret;

  function groundAt(x, z) {
  const ripple = 0.18 * Math.sin(x * 0.21 + z * 0.07) + 0.12 * Math.sin(z * 0.17 - x * 0.05 + 1.3);
  const out = Math.max(0, nearRoute(x, z).d - HALF);
  return ripple + out * out * 0.5;
}

/** Whether (x, z) is out of the wind: within the lee of a rock, on its downwind side. */
  function sheltered(x, z) {
  for (const r of [...ROCKS, STACK]) {
    const dx = x - r.x, dz = z - r.z, along = dx * WIND.x + dz * WIND.z, side = Math.abs(dx * WIND.z - dz * WIND.x);
    if (along > 0 && along < r.r + 3.4 && side < r.r * 0.95) return true;
  }
  return false;
}

/** Keeps her inside the gully: back to the edge of the room either side of the way. */
  function keepInStorm(p, v) {
  const n = nearRoute(p.x, p.z), room = HALF + 2.5;
  if (n.d <= room) return false;
  const ux = (p.x - n.x) / n.d, uz = (p.z - n.z) / n.d;
  p.x -= ux * (n.d - room);
  p.z -= uz * (n.d - room);
  const out = v.x * ux + v.z * uz;
  if (out > 0) { v.x -= out * ux; v.z -= out * uz; }
  return true;
}

  class StormSim {
  constructor() {
    const solids = [...ROCKS, ...CACTI].map((s) => ({ kind: 'cyl', x: s.x, z: s.z, r: s.r, bottom: -4, top: s.top }));
    solids.push(...STAIR.solids);
    for (const b of BEACONS) solids.push({ kind: 'cyl', x: b.x, z: b.z, r: BEACON.r, bottom: -4, top: BEACON.top, look: 'beacon' });
    this.world = { solids, groundAt };
    this.reset();
  }
  reset() {
    this.t = 0;
    this.now = { warn: 0, blow: 0 };
    this.told = false;
    this.lit = 0; // how many beacons are lit
  }
  /** Moves the wind on, and blows her if she's out in it. Returns 'moan' when a gust gathers. */
  update(dt, body) {
    this.t += dt;
    this.now = gustAt(this.t);
    let event = null;
    if (this.now.warn > 0 && !this.told) { this.told = true; event = 'moan'; }
    if (this.now.warn === 0) this.told = false;
    this.out = !!body && !sheltered(body.pos.x, body.pos.z);
    if (body && this.now.blow > 0 && this.out) {
      body.pos.x += WIND.x * WIND.push * this.now.blow * dt;
      body.pos.z += WIND.z * WIND.push * this.now.blow * dt;
    }
    return event;
  }
  /** The next beacon to light, if she's near enough to it. */
  beaconNear(p) {
    const b = BEACONS[this.lit];
    return b && Math.hypot(p.x - b.x, p.z - b.z) < BEACON.reach ? b : null;
  }
  /** A cactus she's touching, if any. */
  prickedBy(p) {
    return CACTI.find((c) => Math.hypot(p.x - c.x, p.z - c.z) < c.r + PRICK && p.y < c.top + 0.3) ?? null;
  }
}
  return { cfg, PAR_TIME, START, ROUTE, HALF, BEACONS, BEACON, LANTERN, WIND, gustAt, ROCKS, STACK, CACTI, PRICK, COINS, nearRoute, STAIR, SECRET, groundAt, sheltered, keepInStorm, StormSim };
}

/** The Badlands' Dust Storm: the wind from the east, across the way. */
export const DUST = makeStorm({
  par: 90, start: { x: 0, z: 4, heading: Math.PI }, half: 20, seed: 7,
  route: [[0, 4], [0, -10], [3, -22], [10, -36], [12, -48], [6, -60], [-4, -72], [-10, -84], [-8, -96], [0, -108], [8, -120], [10, -132], [4, -144], [0, -156]],
  beacons: [[3, -22], [12, -48], [-4, -72], [-8, -96], [8, -120]],
  lantern: { x: 2, y: 0, z: -157 },
  wind: { x: -1, z: 0, period: 7.5, calm: 3.4, warn: 1.7, blow: 2.4, push: 8 },
  rocks: [
    [-2.6, -4, 2.0], [1.2, -15, 2.2], [6.4, -28, 2.4], [8.8, -40, 2.0], [14.2, -54, 2.3], [3.4, -64, 2.6],
    [-3.6, -78, 2.1], [-9.8, -90, 2.4], [-5.2, -102, 2.2], [2.8, -112, 2.5], [9.6, -126, 2.2], [9.4, -138, 2.4], [2.6, -149, 2.0],
  ],
  stack: { x: 18.5, z: -67, r: 1.0, top: 12, clear: 3.2 },
});
export const { PAR_TIME, START, ROUTE, HALF, BEACONS, LANTERN, WIND, gustAt, ROCKS, STACK, CACTI, PRICK, COINS, nearRoute, STAIR, SECRET, groundAt, sheltered, keepInStorm, StormSim } = DUST;

/**
 * The Volcano's third game: The Fog Wind. Across the crater's high floor towards the summit, where
 * the fog pours in over the north rim: every so often a great gust of it comes straight down the way
 * at her, cold and thick, hard enough to push her right back. Behind a rock (on its south side) she's
 * out of it. Old fire bowls, not beacons; and hot vents in the rock, not cactus: they scorch.
 */
export const FOGWIND = makeStorm({
  par: 100, start: { x: 0, z: 4, heading: Math.PI }, half: 16, seed: 23,
  route: [[0, 4], [0, -12], [-5, -24], [-9, -38], [-4, -52], [5, -64], [9, -78], [4, -92], [-4, -104], [-8, -118], [-3, -132], [4, -146], [2, -160], [0, -172]],
  beacons: [[-5, -24], [-4, -52], [9, -78], [-4, -104], [-3, -132], [4, -146]],
  lantern: { x: 0, y: 0, z: -173 },
  wind: { x: 0.2, z: 0.98, period: 7, calm: 3.0, warn: 1.6, blow: 2.4, push: 7.5 },
  rocks: [
    [1.6, -8, 2.0], [-2.2, -18, 2.2], [-7.4, -31, 2.3], [-6.6, -45, 2.1], [0.4, -58, 2.4], [7.6, -70, 2.2], [7.2, -85, 2.5],
    [0.2, -98, 2.2], [-6.4, -111, 2.4], [-6.0, -125, 2.2], [0.8, -139, 2.3], [3.6, -153, 2.2], [1.2, -165, 2.0],
  ],
  stack: { x: -9.5, z: -88, r: 1.0, top: 12, clear: 3.2 },
  across: (i) => (i % 2 ? 1 : -1), // (vents either side of the way, by turns)
});
