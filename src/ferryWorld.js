// Game 5: The Ferry Race. Wren poles the ferryman's raft down a winding channel through the
// fen, against the clock. No three.js in here, so it can be unit tested.
//
// The channel is built from pieces, like the Whispering Wood's path (see whisperingWood.js):
//
//   { go: 30 }                          straight on for 30 m
//   { bend: 60, r: 25 }                 bend 60 degrees to the left round a curve of radius 25 m
//                                       (a minus angle bends to the right)
//   width: 12                           (on any piece) a wider stretch. Normally 9 m.
//   coins: 4                            a line of coins down the stretch, weaving side to side
//   high: [12, 20]                      coins hanging high over the water, this far along: jump for them!
//   snags: [[-2, 8, 'stump']]           things to steer round: [across (+ is right), along, kind]
//                                       kinds: 'stump', 'rock', or 'log' (with its length: [x, z, 'log', 5])
//   rapids: true                        fast water: the current rushes the raft along
//   loop: { side: -1, out: 14, coins: 6 }  a side channel round an island, leaving at the start of
//                                       the stretch and coming back at the end (side -1 is left)
//   secret: [-3, 20]                    the hidden ember, high over the water near the bank (the raft can
//                                       get right under it: a double jump, with the Boots), held out on a
//                                       stone lip from a rock pillar on the bank
//   start / finish: true                the dock where she starts, and the landing at the end
//
// The raft steers like a boat: push forwards with the pole, turn left and right. The current
// always carries it gently downstream. Bumping the banks is harmless; hitting a snag costs a heart.

import { MOVE, toWorld, turn } from './physics.js';

export const RAFT = { r: 1.2, deck: 0.35, pole: 9, back: 4, max: 7.5, turn: 2.2, drag: 0.7, slide: 3.5 };
export const CURRENT = { calm: 1.6, rapids: 4.2 };
export const SNAG = { stump: 0.6, rock: 1.0, log: 0.38 };
export const WIDTH = 9;
const SAMPLE = 0.5;
const DEG = Math.PI / 180;

export const FERRY = {
  id: 'ferry',
  name: 'The Ferry Race',
  blurb: 'Hazel’s ferryman raced the tide down the old channel every night. Pole his raft to the landing before the clock runs down, and steer clear of the snags.',
  parTime: 75,
  pieces: [
    { go: 22, width: 14, start: true },
    { go: 18 },
    { bend: 55, r: 26, coins: 3 },
    { go: 30, snags: [[-2.2, 6, 'stump'], [2.4, 20, 'rock']] },
    { bend: -80, r: 24 },
    { go: 50, coins: 2, loop: { side: -1, out: 14, coins: 6 }, snags: [[0, 18, 'rock'], [2.6, 30, 'log', 3.6], [-2.4, 42, 'stump']] },
    { bend: 60, r: 26, coins: 3 },
    { go: 36, rapids: true, coins: 5, snags: [[-2.6, 10, 'rock'], [2.6, 23, 'rock']] },
    { bend: 70, r: 22 },
    { go: 24, high: [8, 12, 16] },
    { bend: -90, r: 22, coins: 3 },
    { go: 46, loop: { side: 1, out: 13, coins: 5 }, snags: [[-2.6, 10, 'log', 3.6], [1.6, 24, 'stump'], [0, 38, 'rock']] },
    { bend: -40, r: 30 },
    { go: 30, rapids: true, coins: 4 },
    { bend: 45, r: 30, secret: [-3, 18] },
    { go: 26, width: 16, finish: true },
  ],
};

/**
 * Turns the pieces into the channel: a line of samples down the middle (and one for each side
 * channel), the snags, coins and where things are. Each sample is { x, z, yaw, dist, w, flow }.
 */
export function buildRiver(level = FERRY) {
  const main = [], loops = [], snags = [], coins = [], high = [];
  const cur = { x: 0, z: 0, yaw: 0 };
  let dist = 0, start = null, finish = null, secret = null;
  const stretches = [];

  for (const p of level.pieces) {
    const d0 = dist, w = p.width ?? WIDTH, flow = p.rapids ? CURRENT.rapids : CURRENT.calm;
    if ('go' in p) {
      for (let d = 0; d < p.go; d += SAMPLE) {
        const [x, z] = toWorld(cur, 0, -d);
        main.push({ x, z, yaw: cur.yaw, dist: dist + d, w, flow });
      }
      [cur.x, cur.z] = toWorld(cur, 0, -p.go);
      dist += p.go;
    } else {
      const a = p.bend * DEG, len = Math.abs(a) * p.r, n = Math.ceil(len / SAMPLE), ds = len / n, dyaw = a / n;
      for (let i = 0; i < n; i++) {
        main.push({ x: cur.x, z: cur.z, yaw: cur.yaw, dist, w, flow });
        cur.yaw += dyaw / 2;
        [cur.x, cur.z] = toWorld(cur, 0, -ds);
        cur.yaw += dyaw / 2;
        dist += ds;
      }
    }
    stretches.push({ p, d0, d1: dist });
  }
  main.push({ ...cur, dist, w: main[main.length - 1].w, flow: CURRENT.calm });
  smoothWidths(main);

  const at = (d) => main[Math.max(0, Math.min(main.length - 1, Math.round(d / SAMPLE)))];
  const spot = (d, across) => { const s = at(d), [x, z] = toWorld(s, across, 0); return { x, z }; };

  for (const { p, d0, d1 } of stretches) {
    const len = d1 - d0;
    if (p.start) start = { ...spot(d0 + 7, 0), yaw: at(d0 + 7).yaw };
    if (p.finish) finish = { ...spot(d1 - 9, 0), yaw: at(d1 - 9).yaw, dist: d1 - 12 };
    if (p.secret) {
      const side = Math.sign(p.secret[0]) || -1, w = (p.width ?? WIDTH) / 2;
      secret = { ...spot(d0 + p.secret[1], p.secret[0]), y: 6.2, pillar: spot(d0 + p.secret[1], side * (w + 1.0)) };
    }
    for (const [across, along, kind, size] of p.snags ?? []) {
      const s = at(d0 + along), c = spot(d0 + along, across);
      if (kind === 'log') {
        // A log lying across the water, turned a little.
        const [hx, hz] = turn(s.yaw + 0.3, size / 2, 0);
        snags.push({ kind, r: SNAG.log, ax: c.x - hx, az: c.z - hz, bx: c.x + hx, bz: c.z + hz, x: c.x, z: c.z, len: size, yaw: s.yaw + 0.3 });
      } else snags.push({ kind, r: SNAG[kind], ax: c.x, az: c.z, bx: c.x, bz: c.z, x: c.x, z: c.z });
    }
    for (let i = 0; i < (p.coins ?? 0); i++) {
      const along = ((i + 0.5) / p.coins) * len;
      coins.push({ ...spot(d0 + along, i % 2 ? 1.6 : -1.6), y: RAFT.deck + 1.05 });
    }
    for (const along of p.high ?? []) coins.push({ ...spot(d0 + along, 0), y: RAFT.deck + 2.7, high: true });
    if (p.loop) {
      const { side, out, coins: n = 0 } = p.loop, pts = [];
      for (let d = d0; d <= d1 + 0.01; d += SAMPLE) {
        const t = (d - d0) / len, off = side * out * Math.sin(Math.PI * t);
        const c = spot(d, off), s = at(d);
        // The side channel heads a little outwards then back in: turn its flow to follow it.
        const slope = side * out * Math.PI * Math.cos(Math.PI * t) / len;
        pts.push({ x: c.x, z: c.z, yaw: s.yaw - Math.atan(slope), dist: d, w: 6, flow: CURRENT.calm, loop: loops.length });
      }
      loops.push(pts);
      for (let i = 0; i < n; i++) {
        const t = 0.2 + (0.6 * (i + 0.5)) / n, d = d0 + t * len;
        coins.push({ ...spot(d, side * out * Math.sin(Math.PI * t)), y: RAFT.deck + 1.05 });
      }
    }
  }
  coins.forEach((c, i) => { c.id = i; });
  const river = { main, loops, snags, coins, start, finish, secret, length: dist };
  river.grid = gridOf([...main, ...loops.flat()]);
  return river;
}

/** Widths change gradually from one stretch to the next. */
function smoothWidths(samples) {
  const k = 12, w = samples.map((s) => s.w);
  for (let i = 0; i < samples.length; i++) {
    let sum = 0, n = 0;
    for (let j = Math.max(0, i - k); j <= Math.min(samples.length - 1, i + k); j++) { sum += w[j]; n++; }
    samples[i].w = sum / n;
  }
}

const CELL = 6;
function gridOf(samples) {
  const cells = new Map();
  for (const s of samples) {
    const k = `${Math.floor(s.x / CELL)},${Math.floor(s.z / CELL)}`;
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k).push(s);
  }
  return cells;
}

/**
 * How far (x, z) is outside the water (minus: inside, by that much), and the sample of the
 * channel it is in or nearest: its current, and the way back to the middle.
 */
export function channelAt(river, x, z) {
  let best = null, margin = Infinity;
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  for (let i = -2; i <= 2; i++) {
    for (let j = -2; j <= 2; j++) {
      for (const s of river.grid.get(`${cx + i},${cz + j}`) ?? []) {
        const m = Math.hypot(x - s.x, z - s.z) - s.w / 2;
        if (m < margin) { margin = m; best = s; }
      }
    }
  }
  return { margin, s: best };
}

/** The nearest point down the middle of the main channel (search near `hint` if given). */
export function nearestMain(river, x, z, hint = -1) {
  const m = river.main, from = hint < 0 ? 0 : Math.max(0, hint - 60), to = hint < 0 ? m.length : Math.min(m.length, hint + 60);
  let best = from, bd = Infinity;
  for (let i = from; i < to; i++) {
    const d = (m[i].x - x) ** 2 + (m[i].z - z) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

/** Distance from (x, z) to a snag (to its edge), and the way out of it. */
function snagDist(sn, x, z) {
  const dx = sn.bx - sn.ax, dz = sn.bz - sn.az, l2 = dx * dx + dz * dz;
  const t = l2 ? Math.max(0, Math.min(1, ((x - sn.ax) * dx + (z - sn.az) * dz) / l2)) : 0;
  const px = sn.ax + dx * t, pz = sn.az + dz * t, d = Math.hypot(x - px, z - pz);
  return { d: d - sn.r, nx: d ? (x - px) / d : 1, nz: d ? (z - pz) / d : 0 };
}

/** The raft, its rider, and everything that happens to them. */
export class FerrySim {
  constructor(river) {
    this.river = river;
    this.reset();
  }

  reset() {
    const s = this.river.start;
    Object.assign(this, { x: s.x, z: s.z, yaw: s.yaw, vx: 0, vz: 0, hop: 0, vy: 0, airLeft: 0, held: false, safe: 0, time: 0, at: 0, got: new Set(), done: false });
    this.at = nearestMain(this.river, this.x, this.z);
  }

  /** Forwards, in the world: the way the raft is pointing. */
  get ahead() { return turn(this.yaw, 0, -1); }
  /** How fast it is going, along the way it points. */
  get speed() { const [fx, fz] = this.ahead; return this.vx * fx + this.vz * fz; }
  /** Wren's feet, on the deck (or in the air above it). */
  get feet() { return RAFT.deck + this.hop; }

  /** Jump: she hops up on the raft, to reach the coins hanging over the water. */
  pressJump() {
    this.held = true;
    if (this.hop === 0) { this.vy = MOVE.jump; this.airLeft = MOVE.airJumps; return true; }
    if (this.airLeft > 0) { this.vy = MOVE.jump2; this.airLeft--; return true; } // a second hop, with the Boots
    return false;
  }
  releaseJump() { this.held = false; if (this.vy > 0) this.vy *= MOVE.cut; }

  /**
   * One step. `push` is the pole (1 forwards, minus to back off), `steer` turns (1 left, -1 right).
   * Returns what happened: { bump, hit, coins: [ids], finished, landed }.
   */
  update(dt, push, steer) {
    const e = {}, r = this.river;
    this.time += dt;
    this.safe = Math.max(0, this.safe - dt);

    // Turning is a little quicker when moving, as a boat does.
    this.yaw += steer * RAFT.turn * (0.6 + 0.4 * Math.min(1, Math.abs(this.speed) / 3)) * dt;
    const [fx, fz] = this.ahead;

    // The current where the raft is, and the water dragging the raft along with it.
    const here = channelAt(r, this.x, this.z), s = here.s;
    const [cx, cz] = turn(s.yaw, 0, -s.flow);
    let rx = this.vx - cx, rz = this.vz - cz; // speed through the water
    let along = rx * fx + rz * fz, side = rx * -fz + rz * fx;
    along += (push > 0 ? push * RAFT.pole : push * RAFT.back) * dt;
    along *= Math.exp(-RAFT.drag * dt);
    side *= Math.exp(-RAFT.slide * dt); // a raft slides sideways only a little
    along = Math.max(-RAFT.max / 2, Math.min(RAFT.max, along));
    rx = along * fx - side * fz;
    rz = along * fz + side * fx;
    this.vx = rx + cx;
    this.vz = rz + cz;
    this.x += this.vx * dt;
    this.z += this.vz * dt;

    // The banks: she slides along them.
    const bank = channelAt(r, this.x, this.z);
    if (bank.margin > -RAFT.r) {
      const b = bank.s, dx = this.x - b.x, dz = this.z - b.z, d = Math.hypot(dx, dz) || 1, nx = dx / d, nz = dz / d;
      const over = bank.margin + RAFT.r;
      this.x -= nx * over;
      this.z -= nz * over;
      const out = this.vx * nx + this.vz * nz;
      if (out > 0) { this.vx -= out * nx * 1.3; this.vz -= out * nz * 1.3; if (out > 2.5) e.bump = out; }
    }

    // Snags: a knock that costs a heart (not again for a moment), and the raft bounces off.
    for (const sn of r.snags) {
      const { d, nx, nz } = snagDist(sn, this.x, this.z);
      if (d >= RAFT.r) continue;
      this.x += nx * (RAFT.r - d);
      this.z += nz * (RAFT.r - d);
      const into = this.vx * nx + this.vz * nz;
      if (into < 0) { this.vx -= into * nx * 1.6; this.vz -= into * nz * 1.6; }
      if (!this.safe && into < -1) { e.hit = sn; this.safe = 1.5; this.vx *= 0.4; this.vz *= 0.4; }
    }

    // Hopping.
    if (this.hop > 0 || this.vy > 0) {
      this.vy -= MOVE.gravity * (this.vy > 0 ? 1 : MOVE.fall) * dt;
      this.hop += this.vy * dt;
      if (this.hop <= 0) { e.landed = -this.vy; this.hop = 0; this.vy = 0; }
    }

    // Coins: anywhere on the raft, as high as she can reach.
    for (const c of r.coins) {
      if (this.got.has(c.id)) continue;
      if (Math.hypot(c.x - this.x, c.z - this.z) < 1.4 && Math.abs(c.y - (this.feet + 0.9)) < 1.0) {
        this.got.add(c.id);
        (e.coins ??= []).push(c.id);
      }
    }

    // How far down the channel, and the finish.
    this.at = nearestMain(r, this.x, this.z, this.at);
    if (!this.done && r.main[this.at].dist >= r.finish.dist) { this.done = true; e.finished = true; }
    return e;
  }
}
