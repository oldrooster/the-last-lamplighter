// The Wisp Chase: where everything is, and how it moves. No three.js in here, so it can be unit tested.
// wisp.js draws it; main.js plays it.
//
// A misty marsh north of the Fen, at dusk. A will-o'-wisp darts away from Wren, from island to island.
// Each time she gets close, it zips off to the next one, leaving a trail of sparks to show the way.
// Between the islands: tussocks, fallen logs, stepping stones, moss mats that sink while she stands
// on them, and stones that bob up and down with the water. Deep water costs a heart.
//
// The start is at the south (0, 0); the way goes north, towards -z. The water's surface is y = 0.
import { spiralStair } from './stair.js';

export const WATER = 0;
export const BOTTOM = -2.4; // the bottom of the deep water
export const DEEP = 0.9; // deeper than this over her feet, and she can't wade
export const PAR_TIME = 95;

/** The islands the wisp waits on, in order: where it waits, and Wren's checkpoint once she reaches it. */
export const ISLANDS = [
  { x: 0, z: 0, r: 6, top: 0.5 }, // the wisps' island: the start, in a ring of standing stones
  { x: -6.4, z: -26.8, r: 4.5, top: 0.45 },
  { x: 6, z: -44, r: 4, top: 0.45 },
  { x: -2, z: -64, r: 4, top: 0.45 },
  { x: -11, z: -85, r: 4, top: 0.45 },
  { x: 3, z: -100, r: 4, top: 0.45 },
  { x: 0, z: -122.4, r: 5.5, top: 0.5 }, // the lantern's island: the finish
];
/** Little grassy tussocks: [x, z, r]. Part of the ground, like the islands. */
export const TUSSOCKS = [
  [-1, -9.6, 1.5], [-3, -13.2, 1.4], [-2.2, -17.2, 1.4], [-4.6, -20.2, 1.5], // the first hops
  [1.2, -35.6, 1.3], // the stump between the logs
  [-7.6, -62.4, 1.3], [-10.6, -60.4, 1.3], // a side trip off the stepping stones' island, for two coins
  [1, -114.4, 1.4], // the last hop before the lantern
].map(([x, z, r]) => ({ x, z, r, top: 0.35 }));

const SHORE = 3.2; // how steeply the islands drop into deep water (metres down per metre out)
const lump = (isl, x, z) => {
  const d = Math.hypot(x - isl.x, z - isl.z);
  if (d < isl.r) return isl.top - (d / isl.r) ** 6 * 0.12;
  return isl.top - 0.12 - (d - isl.r) * SHORE;
};
/** Height of the ground (the bottom, out in the water). */
/** The secret's stair: four ledges spiralling up round a column of stone beside the lantern, each a double jump. */
export const STAIR = spiralStair({ x: 3.6, z: -120.6, y: 0.5, start: -Math.PI * 0.5, turn: -1 });
export const SECRET = STAIR.secret;

export function groundAt(x, z) {
  let y = BOTTOM;
  for (const i of ISLANDS) y = Math.max(y, lump(i, x, z));
  for (const t of TUSSOCKS) y = Math.max(y, lump(t, x, z));
  return y;
}

/** Fallen trunks lying across the water: from a to b, this wide, their tops this high. */
export const LOG = { w: 1.1, top: 0.6 };
export const LOGS = [
  { a: [-3.6, -29.4], b: [0.2, -34.4] },
  { a: [2.0, -36.6], b: [4.6, -40.8] },
  { a: [2.6, -102.6], b: [0.4, -108.6] },
].map(({ a, b }) => ({ a, b, len: Math.hypot(b[0] - a[0], b[1] - a[1]), yaw: Math.atan2(-(b[0] - a[0]), -(b[1] - a[1])) }));

/** Stepping stones, standing still. */
export const STONE = { r: 0.85, top: 0.45 };
export const STONES = [[4.3, -49.6], [2.6, -52.2], [1.8, -55.6], [0, -58.4]].map(([x, z]) => ({ x, z }));

/** Moss mats: they float, and sink while she stands on one. Off it, they bob back up. */
export const MAT = { r: 1.25, top: 0.25, sink: 0.33, rise: 0.6, thick: 0.3 };
export const MATS = [[-5.1, -69.4], [-5.2, -73.2], [-7.8, -75.8], [-7.9, -79.6], [-0.6, -111]].map(([x, z]) => ({ x, z }));

/** Stones that rise and fall in a slow wave: up out of the water, then right under. */
export const BOB = { r: 0.95, mid: -0.3, amp: 0.9, period: 5, lag: 0.85 };
export const BOBBERS = [[-7.4, -89.7], [-4.5, -91.0], [-3.5, -94.0], [-0.6, -95.3]].map(([x, z], i) => ({ x, z, i }));
export const bobTop = (i, t) => BOB.mid + BOB.amp * Math.sin((t / BOB.period) * Math.PI * 2 - i * BOB.lag);

/** Where she starts, facing north (towards the first tussocks). */
export const START = { x: 0, z: 3, heading: Math.PI }; // (a heading of π faces north, along -z)
/** The great lantern (the finish), and the tall stone beside it with the secret ember on top. */
export const LANTERN = { x: 0, y: 0.5, z: -124.9 };
export const PILLAR = { x: 3.6, z: -120.6, r: 1.0, clear: 3.2 }; // (the column of the secret's stair, STAIR, below)
/** The standing stones round the start and the finish: [x, z]. */
export const STANDING = [
  ...[0.3, 1.2, 2.1, 3.0, 3.9, 5.2].map((a) => [Math.cos(a) * 4.6, Math.sin(a) * 4.6 + 0.6]),
  ...[3.6, 4.5, 5.4, 0.2, 1.5].map((a) => [Math.cos(a) * 4.2, -122.4 + Math.sin(a) * 4.2]),
].filter(([x, z]) => Math.hypot(x - PILLAR.x, z - PILLAR.z) > PILLAR.clear + 0.6 && Math.hypot(x - LANTERN.x, z - LANTERN.z) > 2.5 && Math.abs(x) > 1.6);

/** The flame coins, in the air above where she can stand (or ride). */
const on = (x, z, top) => ({ x, y: top + 1, z });
const logMid = (l, t) => on(l.a[0] + (l.b[0] - l.a[0]) * t, l.a[1] + (l.b[1] - l.a[1]) * t, LOG.top);
export const COINS = [
  on(-1.5, 1, 0.5), // (in the open, just ahead of where she starts: not behind the stones or the wisp)
  ...TUSSOCKS.slice(0, 4).map((t) => on(t.x, t.z, t.top)),
  logMid(LOGS[0], 0.5), on(TUSSOCKS[4].x, TUSSOCKS[4].z, 0.35), logMid(LOGS[1], 0.5),
  on(STONES[1].x, STONES[1].z, STONE.top), on(STONES[3].x, STONES[3].z, STONE.top),
  on(TUSSOCKS[5].x, TUSSOCKS[5].z, 0.35), on(TUSSOCKS[6].x, TUSSOCKS[6].z, 0.35),
  on(MATS[0].x, MATS[0].z, MAT.top), on(MATS[2].x, MATS[2].z, MAT.top),
  on(BOBBERS[1].x, BOBBERS[1].z, BOB.mid + BOB.amp), on(BOBBERS[2].x, BOBBERS[2].z, BOB.mid + BOB.amp),
  on(MATS[4].x, MATS[4].z, MAT.top), on(TUSSOCKS[7].x, TUSSOCKS[7].z, 0.35),
];

/** How close she must get to the wisp to make it fly on. */
export const CATCH = 2.4;
/** Where the wisp hovers on island i (a little in from the side she comes from, so she meets it). */
export function wispSpot(i) {
  const isl = ISLANDS[i];
  return { x: isl.x, y: isl.top + 1.5, z: isl.z };
}

/** Everything that doesn't move. */
function fixedSolids() {
  const s = [];
  for (const l of LOGS) s.push({ kind: 'box', min: [-LOG.w / 2, LOG.top - 1, -l.len], max: [LOG.w / 2, LOG.top, 0], o: l.a, yaw: l.yaw, look: 'log' });
  for (const st of STONES) s.push({ kind: 'cyl', x: st.x, z: st.z, r: STONE.r, bottom: BOTTOM, top: STONE.top, look: 'stone' });
  for (const [x, z] of STANDING) s.push({ kind: 'cyl', x, z, r: 0.5, bottom: BOTTOM, top: 3 });
  s.push(...STAIR.solids);
  s.push({ kind: 'cyl', x: LANTERN.x, z: LANTERN.z, r: 0.7, bottom: BOTTOM, top: 9 });
  return s;
}

export class WispSim {
  constructor() {
    this.mats = MATS.map((m) => ({ kind: 'cyl', look: 'mat', x: m.x, z: m.z, r: MAT.r, top: MAT.top, bottom: MAT.top - MAT.thick, delta: null }));
    this.bobbers = BOBBERS.map((b) => ({ kind: 'cyl', look: 'bob', i: b.i, x: b.x, z: b.z, r: BOB.r, top: 0, bottom: BOTTOM, delta: null }));
    this.world = { solids: [...fixedSolids(), ...this.mats, ...this.bobbers], groundAt };
    this.reset();
  }

  reset() {
    this.t = 0;
    for (const m of this.mats) { m.top = MAT.top; m.bottom = MAT.top - MAT.thick; m.delta = null; }
    this.#bob(true);
  }

  /** `standing` is the solid she is standing on (or null). */
  update(dt, standing) {
    this.t += dt;
    for (const m of this.mats) {
      const top = m === standing ? Math.max(BOTTOM + MAT.thick, m.top - MAT.sink * dt) : Math.min(MAT.top, m.top + MAT.rise * dt);
      m.delta = [0, top - m.top, 0];
      m.top = top;
      m.bottom = top - MAT.thick;
    }
    this.#bob(false);
  }

  #bob(jump) {
    for (const b of this.bobbers) {
      const top = bobTop(b.i, this.t);
      b.delta = jump ? null : [0, top - b.top, 0];
      b.top = top;
    }
  }
}

// --- The wisp: it waits over an island, and when she comes near, it flies on to the next --------------
// It flies along the way she has to go, over each piece in turn, so its trail of sparks shows the way.

const mid = (p) => ({ x: p.x, z: p.z });
const logEnds = (l) => [{ x: l.a[0], z: l.a[1] }, { x: l.b[0], z: l.b[1] }];
/** The points the wisp passes over, on the way to island i (from island i - 1). */
export const LEGS = [
  [],
  [...TUSSOCKS.slice(0, 4).map(mid)],
  [...logEnds(LOGS[0]), mid(TUSSOCKS[4]), ...logEnds(LOGS[1])],
  [...STONES.map(mid)],
  [...MATS.slice(0, 4).map(mid)],
  [...BOBBERS.map(mid)],
  [...logEnds(LOGS[2]), mid(MATS[4]), mid(TUSSOCKS[7])],
].map((pts, i) => (i ? [...pts, wispSpot(i)] : pts));

const FLY_SPEED = 7; // metres a second
export class Guide {
  constructor() { this.reset(); }
  reset() {
    this.at = 0; // the island it is at (or flying to)
    this.path = null; // the points it is flying through, while it flies
    this.pos = { ...wispSpot(0) };
    this.t = 0;
  }
  get waiting() { return !this.path; }
  /** Off to the next island. */
  go() {
    if (this.at >= ISLANDS.length - 1) return false;
    this.at++;
    this.path = [{ ...this.pos }, ...LEGS[this.at]];
    this.leg = 0; // which stretch of the path it is on
    this.along = 0;
    return true;
  }
  update(dt) {
    this.t += dt;
    if (!this.path) {
      // Hovering: a slow, lazy bob and sway over its island.
      const s = wispSpot(this.at), t = this.t;
      this.pos = { x: s.x + Math.sin(t * 1.3) * 0.35, y: s.y + Math.sin(t * 2.1) * 0.25, z: s.z + Math.cos(t * 0.9) * 0.35 };
      return;
    }
    this.along += FLY_SPEED * dt;
    for (;;) {
      const a = this.path[this.leg], b = this.path[this.leg + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 0.01;
      if (this.along < len) {
        const k = this.along / len, ya = a.y ?? 1.4, yb = b.y ?? 1.4;
        this.pos = { x: a.x + (b.x - a.x) * k, y: ya + (yb - ya) * k + Math.sin(k * Math.PI) * Math.min(1.2, len * 0.25), z: a.z + (b.z - a.z) * k };
        return;
      }
      this.along -= len;
      if (++this.leg >= this.path.length - 1) { this.path = null; this.pos = { ...b, y: b.y ?? 1.4 }; return; }
    }
  }
  /** Is Wren near enough to it to send it on? */
  near(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) < CATCH && Math.abs(p.y + 0.8 - this.pos.y) < 2.5; }
}
