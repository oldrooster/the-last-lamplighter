// The Echoing Canyon's third game: The Echo Stones. Up a slot canyon, a row of round chambers, one
// after another, each shut off from the next by a slab of stone. In each, a ring of old carved
// stones is set into the floor, and just inside the way in, a flat stone to stand on (the listening
// stone). Stand on it, and the carved stones ring, one after another, a little tune, and the canyon
// rings it back. Step on them in the same order, and the slab sinks into the floor. Step on the
// wrong one and it cracks, and that costs a heart; the tune plays again. In later chambers the tune
// is longer and quicker, and some of the stones are raised up, so getting to each takes a jump.
//
// Everything here is plain numbers (no three.js), so it can be tested. Distances are metres, from
// where she starts; she goes north, towards -z.
import { spiralStair } from './stair.js';
import { toWorld } from './physics.js';

export const PAR_TIME = 110;
export const START = { x: 0, z: 6, heading: Math.PI }; // (a heading of π faces north, along -z)
const HALF = 2.1; // half the width of the passages between chambers

/**
 * The chambers: where, how big round, how many stones, how many notes in the tune, how quickly it
 * plays (seconds a note), and how high its stones are raised (repeating round the ring).
 */
const ROOMS_AT = [
  { x: 0, z: -14, r: 8, n: 4, len: 3, beat: 0.85, rise: [0.15] },
  { x: 3, z: -38, r: 8, n: 4, len: 4, beat: 0.8, rise: [0.15] },
  { x: -1, z: -63, r: 10, n: 5, len: 4, beat: 0.75, rise: [0.15] },
  { x: 2, z: -89, r: 9, n: 5, len: 5, beat: 0.7, rise: [0.15, 0.85] },
  { x: 0, z: -115, r: 9.5, n: 6, len: 5, beat: 0.65, rise: [0.15, 0.85, 1.35] },
];
/** The end: a small round chamber with the lantern in it. */
export const LANTERN = { x: -1, y: 0, z: -137, r: 5 };

export const STONE = { r: 0.8 }; // (each carved stone's radius)
export const DAIS = { r: 1.05, top: 0.15 }; // the listening stone

/** The tune for chamber k: never the same stone twice in a row. Fixed, so it can be learnt. */
function tune(k, n, len) {
  let s = 17 + k * 31;
  const rand = () => ((s = (s * 16807) % 2147483647) / 2147483647), out = [];
  for (let i = 0; i < 5; i++) rand(); // (the first few from a small seed are all small)
  while (out.length < len) {
    // (stones not rung yet first, so a tune goes round the ring)
    const fresh = [...Array(n).keys()].filter((j) => !out.includes(j)), pick = fresh.length ? fresh : [...Array(n).keys()].filter((j) => j !== out[out.length - 1]);
    out.push(pick[Math.floor(rand() * pick.length)]);
  }
  return out;
}

const points = [[START.x, START.z], ...ROOMS_AT.map((r) => [r.x, r.z]), [LANTERN.x, LANTERN.z]];
/** The passages: from the start to the first chamber, between the chambers, and on to the end. */
export const PASSAGES = points.slice(1).map(([x, z], i) => ({ a: points[i], b: [x, z] }));

export const ROOMS = ROOMS_AT.map((r, k) => {
  const [px, pz] = points[k], [nx, nz] = points[k + 2];
  const inYaw = Math.atan2(-(r.x - px), -(r.z - pz)), outYaw = Math.atan2(-(nx - r.x), -(nz - r.z)); // (facing in, and facing on out)
  const c = { x: r.x, z: r.z };
  const dais = (([x, z]) => ({ x, z }))(toWorld({ ...c, yaw: inYaw }, 0, r.r - 2.2));
  // The stones: round the middle, half way out, none right on the way through.
  const turnBy = (r.n % 2 ? 0.25 : 0.5) * ((Math.PI * 2) / r.n), ring = r.r * 0.5;
  const stones = Array.from({ length: r.n }, (_, j) => {
    const a = inYaw + turnBy + (j * Math.PI * 2) / r.n, [x, z] = toWorld({ ...c, yaw: a }, 0, -ring);
    return { x, z, r: STONE.r, top: r.rise[j % r.rise.length], j };
  });
  // The slab across the way out, on the chamber's edge.
  const [dx, dz] = toWorld({ ...c, yaw: outYaw }, 0, -r.r);
  const door = { x: dx, z: dz, yaw: outYaw };
  // Two low shelves of rock against the wall either side, each with a coin on top.
  const shelves = [-1, 1].map((side) => { const [x, z] = toWorld({ ...c, yaw: (inYaw + outYaw) / 2 }, side * (r.r - 1.6), 0); return { x, z, r: 0.85, top: 1.0 }; });
  return { ...r, k, inYaw, outYaw, dais, stones, door, shelves, tune: tune(k, r.n, r.len) };
});

/** The secret: up a stair of four ledges round a column of rock by the wall of the middle chamber, each a double jump up, the first facing into the room; the ember on the top one. */
const mid = ROOMS[2];
const atMid = (deg, rr) => (([x, z]) => ({ x, z }))(toWorld({ x: mid.x, z: mid.z, yaw: mid.outYaw + (deg * Math.PI) / 180 }, 0, -rr));
export const STACK = { ...atMid(140, mid.r - 3.2), r: 0.6, clear: 2.1 };
export const STAIR = spiralStair({ x: STACK.x, z: STACK.z, y: 0, start: Math.atan2(mid.x - STACK.x, mid.z - STACK.z), r: 1.3, size: 1.6, column: STACK.r });
export const SECRET = STAIR.secret;

/** The coins: three along each passage, and one on each shelf. */
export const COINS = [
  ...PASSAGES.flatMap(({ a, b }, i) => {
    // (along the open part, between the chambers' rims)
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), t0 = (i ? ROOMS_AT[i - 1].r : 0) / len, t1 = 1 - (ROOMS_AT[i]?.r ?? LANTERN.r) / len;
    return [0.2, 0.5, 0.8].map((k) => t0 + (t1 - t0) * k).map((t) => ({ x: a[0] + (b[0] - a[0]) * t, y: 1, z: a[1] + (b[1] - a[1]) * t }));
  }),
  ...ROOMS.flatMap((r) => r.shelves.map((s) => ({ x: s.x, y: s.top + 1, z: s.z }))),
].filter((c) => !ROOMS.some((r) => Math.hypot(c.x - r.x, c.z - r.z) < r.r - 0.5 && !r.shelves.some((s) => s.x === c.x && s.z === c.z)));

/** The floor: flat sand, all the way. */
export const groundAt = () => 0;

/** Whether (x, z) is in the open: in a chamber, the end, or a passage (`pad` metres in from the walls). */
export function inside(x, z, pad = 0) {
  if (ROOMS.some((r) => Math.hypot(x - r.x, z - r.z) < r.r - pad)) return true;
  if (Math.hypot(x - LANTERN.x, z - LANTERN.z) < LANTERN.r - pad) return true;
  return PASSAGES.some(({ a, b }) => segDist(x, z, a, b).d < HALF - pad) || Math.hypot(x - START.x, z - START.z) < 3 - pad;
}
function segDist(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), px = ax + dx * t, pz = az + dz * t;
  return { d: Math.hypot(x - px, z - pz), x: px, z: pz };
}

/** Keeps her in the open: back to the nearest wall if she has gone through one. */
export function keepInEcho(p, v) {
  const room = 0.35;
  if (inside(p.x, p.z, room)) return false;
  // The nearest point in the open: on a chamber's rim, or a passage's side.
  let best = null;
  const tryAt = (x, z) => { const d = Math.hypot(p.x - x, p.z - z); if (!best || d < best.d) best = { x, z, d }; };
  for (const r of [...ROOMS, { ...LANTERN }]) {
    const d = Math.hypot(p.x - r.x, p.z - r.z) || 1, k = (r.r - room) / d;
    tryAt(r.x + (p.x - r.x) * k, r.z + (p.z - r.z) * k);
  }
  for (const { a, b } of PASSAGES) {
    const s = segDist(p.x, p.z, a, b), k = (HALF - room) / (s.d || 1);
    tryAt(s.x + (p.x - s.x) * k, s.z + (p.z - s.z) * k);
  }
  const nx = (p.x - best.x) / (best.d || 1), nz = (p.z - best.z) / (best.d || 1);
  p.x = best.x;
  p.z = best.z;
  const out = v.x * nx + v.z * nz;
  if (out > 0) { v.x -= out * nx; v.z -= out * nz; }
  return true;
}

/** The slab across a chamber's way out, as a solid box (`off` once it has sunk). */
const slab = (d) => ({ kind: 'box', o: [d.x, d.z], yaw: d.yaw, min: [-HALF - 1.2, -1, -0.45], max: [HALF + 1.2, 4.5, 0.45], look: 'door' });

export class EchoSim {
  constructor() {
    this.doors = ROOMS.map((r) => slab(r.door));
    const cyl = (s, look) => ({ kind: 'cyl', x: s.x, z: s.z, r: s.r, bottom: -1, top: s.top, look });
    const solids = [...this.doors, ...STAIR.solids];
    for (const r of ROOMS) {
      solids.push(cyl({ ...r.dais, ...DAIS }, 'dais'));
      for (const s of r.stones) solids.push(cyl(s, 'stone'));
      for (const s of r.shelves) solids.push(cyl(s, 'rock'));
    }
    this.world = { solids, groundAt };
    this.reset();
  }

  reset() {
    this.room = 0; // the chamber she's working on
    this.solved = 0; // how many chambers are open
    this.phase = 'idle'; // 'idle' (not heard it yet) | 'playing' (the tune) | 'listen' (her turn) | 'done' (all open)
    this.t = 0;
    this.got = 0; // how many notes of the tune she has stepped so far
    this.on = null; // the stone she's standing on
    this.wait = 0; // (before the tune plays again, after a wrong step)
    this.lit = new Map(); // stone index -> seconds left glowing, in chamber `litRoom`
    this.litRoom = 0; // (the chamber those stones are in: the one just solved, for a moment after)
    this.cracked = -1; // (a stone that just cracked, for the view)
    for (const d of this.doors) d.off = false;
  }

  /** Which chamber (x, z) is in, or -1. */
  roomAt(x, z) { return ROOMS.findIndex((r) => Math.hypot(x - r.x, z - r.z) < r.r); }

  /** What she's standing on: { dais } or { stone } in chamber `room`, or null. */
  standing(body) {
    if (!body.grounded) return null;
    const r = ROOMS[this.room], p = body.pos;
    if (!r) return null;
    if (Math.hypot(p.x - r.dais.x, p.z - r.dais.z) < DAIS.r + 0.1 && Math.abs(p.y - DAIS.top) < 0.1) return 'dais';
    const s = r.stones.find((s) => Math.hypot(p.x - s.x, p.z - s.z) < s.r + 0.12 && Math.abs(p.y - s.top) < 0.1);
    return s ? s.j : null;
  }

  playTune() {
    this.phase = 'playing'; this.t = -0.5; this.next = 0; this.got = 0;
    if (this.litRoom !== this.room) { this.lit.clear(); this.litRoom = this.room; }
  }

  /**
   * Moves the chamber on. Returns what happened, if anything: { ring: j } as a stone rings,
   * { wrong: j } on a wrong step, { open: k } as a slab sinks, { right: j } on a right one.
   */
  update(dt, body) {
    const events = [], r = ROOMS[this.room];
    for (const [j, left] of this.lit) { if (left - dt <= 0) this.lit.delete(j); else this.lit.set(j, left - dt); }
    if (!r) return events;
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.playTune();
    const on = body ? this.standing(body) : null, stepped = on !== this.on && on !== null ? on : null;
    this.on = on;
    if (this.phase === 'playing') {
      // One note a beat, each stone glowing as it rings.
      this.t += dt;
      while (this.next < r.tune.length && this.t >= this.next * r.beat) {
        const j = r.tune[this.next++];
        this.lit.set(j, r.beat * 0.75);
        events.push({ ring: j });
      }
      if (this.t >= r.tune.length * r.beat) this.phase = 'listen';
      return events;
    }
    if (stepped === 'dais' && this.wait <= 0) { this.playTune(); return events; }
    if (this.phase !== 'listen' || typeof stepped !== 'number') return events;
    if (stepped === r.tune[this.got]) {
      this.got++;
      this.litRoom = this.room;
      this.lit.set(stepped, 0.6);
      events.push({ ring: stepped }, { right: stepped });
      if (this.got === r.tune.length) {
        this.doors[this.room].off = true;
        events.push({ open: this.room });
        this.solved++;
        // (every stone of the tune glows together for a moment, the last one stepped too)
        for (const j of r.tune) this.lit.set(j, 1.4);
        this.room++;
        this.phase = this.room < ROOMS.length ? 'idle' : 'done';
      }
    } else {
      events.push({ wrong: stepped });
      this.cracked = stepped;
      this.phase = 'idle';
      this.got = 0;
      this.wait = 1.4; // (then the tune again)
    }
    return events;
  }
}
