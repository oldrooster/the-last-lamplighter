// The Snowfields' first game: The Sled Run. Not a three-lane run: a whole open mountainside, and
// Wren on Hazel's old sled, free to go where she likes across it. Steer left and right (the sled
// turns, it doesn't step sideways), push forward to tuck down and go faster, pull back to dig in
// her heels and slow down, and Jump to hop the sled into the air. Kickers of packed snow throw her
// high; crevasses cut right across the slope (jump them, take a kicker, or find the snow bridge);
// firs stand in groves to weave through; rocks can be jumped. A fir or a rock is a heart lost; a
// crevasse is a heart and back to the last lantern post. All the way down to the great lantern at
// the bottom.
//
// The secret: halfway down, the slope levels out onto a long shelf, and along it stand four great
// steps of ice, each just too high above the last for a single jump. With the Boots, hop up all
// four, and the ember is at the end of the top one.
//
// Measurements: `s` is how far down the slope (the world's -z), x across it. No three.js in here.

export const G = 28, JUMP = 11; // (the same as on foot)
export const LENGTH = 640;
export const PAR = 58;

/** How steep each stretch is (metres down per metre along), from the top. */
const GRADES = [
  [0, 0.12], // the push off
  [40, 0.24], // the open slope
  [150, 0.27], // the first crevasse, then the firs
  [210, 0.04], // the shelf (where the steps of ice are)
  [335, 0.3], // the steep: two crevasses and boulders
  [480, 0.27], // the forest
  [585, 0.06], // the run out to the lantern
];

/** The ground's height down the middle (no kickers, no bumps). */
export function base(s) {
  let y = 0;
  for (let i = 0; i < GRADES.length; i++) {
    const [a, g] = GRADES[i], b = GRADES[i + 1]?.[0] ?? Infinity;
    if (s <= a) break;
    y -= (Math.min(s, b) - a) * g;
  }
  return y;
}
export const gradeAt = (s) => { let g = GRADES[0][1]; for (const [a, k] of GRADES) if (s >= a) g = k; return g; };
/** The middle of the run, and how far either side of it there's snow to ride on. */
export const cx = (s) => 10 * Math.sin(s / 90) + 4 * Math.sin(s / 31 + 1);
export const hw = (s) => 15 + 3 * Math.sin(s / 45);

// --- What's on the slope --------------------------------------------------------------------------
function seeded(n) { return () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646; }

/** Kickers: a wedge of snow rising `h` over `len`, then a sharp drop (the lip). */
export const KICKERS = [
  { s: 88, off: -4, w: 5, len: 6, h: 1.3 },
  { s: 120, off: 6, w: 5, len: 6, h: 1.5 },
  { s: 155, off: 0, w: 7, len: 5, h: 2.4 }, // (the first crevasse is just past its lip)
  { s: 236, off: -9, w: 5, len: 6, h: 1.6 }, // (on the shelf, over the bumps)
  { s: 357, off: 3, w: 7, len: 5, h: 2.4 }, // (the second crevasse)
  { s: 415, off: -6, w: 7, len: 5, h: 2.4 }, // (the third)
  { s: 455, off: 5, w: 5, len: 6, h: 1.8 }, // (over the boulders)
];
/** Crevasses, right across the slope: only a narrow bridge of snow over each, off to one side. */
export const CREVASSES = [
  { s: 162, len: 7, bridge: { off: -10, w: 3 } },
  { s: 364, len: 8, bridge: { off: 11, w: 2.6 } },
  { s: 422, len: 8, bridge: { off: -12, w: 2.4 } },
];
/** Lantern posts: the places she starts again from. */
export const CHECKPOINTS = [6, 140, 225, 340, 470].map((s) => ({ s, x: cx(s) }));
export const FINISH = { s: LENGTH - 12, x: cx(LENGTH - 12) };
/** Bumps on the shelf's left side, and in the steep: small hills that throw her up a little at speed. */
const BUMPS = [{ s0: 228, s1: 300, side: -1 }, { s0: 432, s1: 470, side: 0 }];

/** The steps of ice: four long blocks along the shelf's right side, each 2.7 m above the last. */
export const STEPS = [0, 1, 2, 3].map((i) => {
  const s0 = 222 + i * 27, s1 = s0 + 24, x = cx(270) + hw(270) - 4.2; // (all in a line, along the shelf's right side)
  return { i, s0, s1, x0: x - 3, x1: x + 3, top: base(222) + 2.7 * (i + 1) }; // (each 2.7 m above the last)
});
/** The run's two edges at s (wider on the right along the shelf, where the steps stand clear of the bank). */
export function edges(s) {
  let right = cx(s) + hw(s);
  for (const t of STEPS) if (s > t.s0 - 30 && s < t.s1 + 30) right = Math.max(right, t.x1 + 3);
  return [cx(s) - hw(s), right];
}
export const SECRET = (() => { const t = STEPS[3]; return { s: t.s1 - 3, x: (t.x0 + t.x1) / 2, y: t.top + 1.1 }; })();

const rand = seeded(11);
/** Firs and rocks, kept off the kickers, their landings, the bridges, the steps and the posts. */
export const TREES = [], ROCKS = [];
{
  const clear = (x, s, r) => {
    { const [l, r2] = edges(s); if (x < l + r || x > r2 - r) return false; }
    for (const k of KICKERS) if (s > k.s - 10 && s < k.s + k.len + 22 && Math.abs(x - (cx(k.s) + k.off)) < k.w / 2 + 3.5) return false;
    for (const c of CREVASSES) {
      if (s > c.s - 6 && s < c.s + c.len + 8) return false;
      if (s > c.s - 30 && s < c.s + c.len + 16 && Math.abs(x - (cx(c.s) + c.bridge.off)) < 3) return false;
    }
    for (const t of STEPS) if (s > t.s0 - 14 && s < t.s1 + 4 && x > t.x0 - 3) return false;
    for (const p of [...CHECKPOINTS, FINISH]) if (Math.abs(s - p.s) < 12) return false;
    if (s < 20 || s > FINISH.s - 10) return false;
    return [...TREES, ...ROCKS].every((q) => Math.hypot(q.x - x, q.s - s) > q.r + r + 3.8);
  };
  // How thick the firs stand down each stretch (tries per 10 m).
  const groves = [[30, 150, 2], [175, 210, 6], [300, 335, 4], [335, 480, 3], [480, 585, 7]];
  for (const [a, b, n] of groves) for (let s = a; s < b; s += 10) for (let k = 0; k < n; k++) {
    const ss = s + rand() * 10, x = cx(ss) + (rand() * 2 - 1) * hw(ss);
    if (clear(x, ss, 0.8)) TREES.push({ x, s: ss, r: 0.8 });
  }
  for (const [a, b, n] of [[60, 150, 1], [340, 480, 2]]) for (let s = a; s < b; s += 10) for (let k = 0; k < n; k++) {
    const ss = s + rand() * 10, x = cx(ss) + (rand() * 2 - 1) * hw(ss);
    if (clear(x, ss, 1.1)) ROCKS.push({ x, s: ss, r: 1.1, h: 0.9 });
  }
}

/** The lift from kickers and bumps at (x, s), above the slope's own height. */
function lift(x, s) {
  let y = 0;
  for (const k of KICKERS) if (s >= k.s && s <= k.s + k.len && Math.abs(x - (cx(k.s) + k.off)) <= k.w / 2) y = Math.max(y, (k.h * (s - k.s)) / k.len);
  for (const b of BUMPS) if (s > b.s0 && s < b.s1) {
    const off = x - cx(s);
    if (b.side < 0 && off > -2) continue;
    y += Math.max(0, Math.sin(s * 0.45) * Math.sin(x * 0.55)) * 0.55;
  }
  return y;
}
export const inCrevasse = (x, s) => CREVASSES.some((c) => s > c.s && s < c.s + c.len && Math.abs(x - (cx(c.s) + c.bridge.off)) > c.bridge.w / 2);
/** The snow under (x, s), with nothing to stand on (null) over a crevasse. Not counting the steps. */
export function ground(x, s) {
  if (inCrevasse(x, s)) return null;
  return base(s) + lift(x, s);
}
export const stepAt = (x, s) => STEPS.find((t) => s >= t.s0 && s <= t.s1 && x >= t.x0 && x <= t.x1);
/** Where she'd stand at (x, s) coming down from y: the top of a step if she's above it, else the snow. */
export function support(x, s, y) {
  const t = stepAt(x, s), g = ground(x, s);
  if (t && y >= t.top - 0.35) return t.top;
  return g;
}

/** Coins: lines down the open snow, round the firs, over the bridges, and in the air off the kickers. */
export const COINS = [];
{
  const add = (x, s, y) => COINS.push({ id: COINS.length, x, s, y });
  // A line down the middle of the push off, and lines down the open slope.
  for (let i = 0; i < 5; i++) add(cx(24 + i * 4), 24 + i * 4, base(24 + i * 4) + 0.9);
  for (const [s, off] of [[60, -8], [100, 9], [190, -6], [312, 0], [500, 6], [540, -7], [565, -3]]) for (let i = 0; i < 3; i++) {
    const ss = s + i * 4, x = cx(ss) + off;
    if (TREES.every((t) => Math.hypot(t.x - x, t.s - ss) > 2.2)) add(x, ss, base(ss) + lift(x, ss) + 0.9);
  }
  // Over each bridge: the slow way gets coins too.
  for (const c of CREVASSES) for (let i = 0; i < 3; i++) { const ss = c.s + 1 + i * (c.len - 2) / 2; add(cx(c.s) + c.bridge.off, ss, base(ss) + 0.9); }
  // In the air off three of the kickers, where she flies at a good speed. (Not the ones by the
  // crevasses: their bridges have coins, and she can't take both ways.)
  for (const k of [KICKERS[1], KICKERS[3], KICKERS[6]]) {
    // (her height off the lip, in the air, with no jump)
    // (slower off the shelf, where it's nearly flat)
    const v = gradeAt(k.s) < 0.1 ? 9.5 : 13, s0 = k.s + k.len, y0 = base(s0) + k.h, vy = v * (k.h / k.len) - v * gradeAt(s0);
    for (const t of [0.12, 0.28, 0.44]) add(cx(k.s) + k.off, s0 + v * t, y0 + vy * t - (G / 2) * t * t + 0.5);
  }
  // On the shelf's bumps.
  for (let i = 0; i < 4; i++) { const ss = 262 + i * 6, x = cx(ss) - 8; add(x, ss, base(ss) + lift(x, ss) + 1.1); }
}

// --- Riding it ------------------------------------------------------------------------------------
export const RIDE = { turn: 1.9, airTurn: 0.7, settle: 0.5, maxTurn: 1.2, pull: 9, tuck: 2.4, brake: 8, drag: 0.04, air: 0.0045, top: 24, hurtSpeed: 3 };

export class SlopeSim {
  constructor() { this.reset(); }
  reset(cp = CHECKPOINTS[0]) {
    const x = cp.x ?? cx(cp.s);
    Object.assign(this, { x, s: cp.s, y: base(cp.s) + lift(x, cp.s), vy: 0, heading: 0, speed: 4, grounded: true, doubled: false, hurt: 0, lastVy: null, events: [], got: this.got ?? new Set(), cp: CHECKPOINTS.indexOf(cp), done: false, secret: false });
  }
  /** Back to the last lantern post it passed, after a fall. Coins it got stay got. */
  respawn() { const got = this.got, cp = this.cp; this.reset(CHECKPOINTS[Math.max(0, cp)]); this.got = got; this.cp = cp; }
  get z() { return -this.s; }
  /** One step: `ctl` is { steer: -1..1, push: -1..1 (forward tucks, back brakes), jump: pressed this step, boots }. */
  update(dt, ctl = {}) {
    const R = RIDE, steer = ctl.steer ?? 0, push = ctl.push ?? 0;
    this.hurt = Math.max(0, this.hurt - dt);
    // Turning: the sled carves round; in the air she can only lean a little.
    const rate = this.grounded ? R.turn : R.airTurn;
    if (Math.abs(steer) > 0.1) this.heading += steer * rate * dt;
    else if (this.grounded) this.heading -= Math.sign(this.heading) * Math.min(Math.abs(this.heading), R.settle * dt);
    this.heading = Math.max(-R.maxTurn, Math.min(R.maxTurn, this.heading));
    // Speed: downhill pulls her on, faster the straighter she points; tuck or brake; the air and the snow slow her.
    if (this.grounded) {
      const g = gradeAt(this.s);
      let a = (R.pull * g) / Math.sqrt(1 + g * g) * Math.cos(this.heading) - R.drag * this.speed - R.air * this.speed * this.speed;
      if (push > 0.2) a += R.tuck * push;
      if (push < -0.2) a += R.brake * push;
      a -= Math.abs(steer) * this.speed * 0.08; // (carving hard scrubs speed)
      this.speed = Math.max(0, Math.min(R.top, this.speed + a * dt));
    }
    // Jump: a hop off the snow; with the Boots, once more in the air.
    if (ctl.jump) {
      if (this.grounded) { this.vy = Math.max(this.vy, 0) + JUMP; this.grounded = false; this.doubled = false; this.events.push({ type: 'jump' }); }
      else if (ctl.boots && !this.doubled) { this.vy = JUMP; this.doubled = true; this.events.push({ type: 'jump', double: true }); }
    }
    // Move.
    this.x += Math.sin(this.heading) * this.speed * dt;
    this.s += Math.cos(this.heading) * this.speed * dt;
    // The edges of the run: banks of deep snow and the trees beyond turn her back in (no harm).
    const [eL, eR] = edges(this.s);
    if (this.x < eL + 0.6 || this.x > eR - 0.6) {
      this.x = Math.max(eL + 0.6, Math.min(eR - 0.6, this.x));
      this.heading = -this.heading * 0.4;
      this.speed *= 0.7;
      this.events.push({ type: 'bank' });
    }
    // The front of a step of ice, hit below its top: a bump back.
    // A step of ice, run into below its top: out by the nearest face. Its front stops her; its sides turn her.
    const t = stepAt(this.x, this.s);
    if (t && this.y < t.top - 0.35) {
      const front = this.s - t.s0, left = this.x - t.x0, right = t.x1 - this.x, back = t.s1 - this.s, least = Math.min(front, left, right, back);
      if (least === front) { this.s = t.s0 - 0.01; this.speed = Math.min(this.speed, 2); }
      else if (least === back) this.s = t.s1 + 0.01;
      else { this.x = least === left ? t.x0 - 0.01 : t.x1 + 0.01; this.heading = 0; this.speed *= 0.97; } // (along the side of it, scraping)
      this.events.push({ type: 'bank' });
    }
    // Up and down: follow the snow, until it drops away faster than she falls (a lip, a crest), or there's none.
    const under = support(this.x, this.s, this.y);
    if (this.grounded) {
      const fallTo = this.y - (G / 2) * dt * dt + this.vyGround() * dt;
      if (under === null || fallTo > under + 0.06) { this.grounded = false; this.vy = this.vyGround(); }
      else { this.lastVy = (under - this.y) / dt; this.y = under; }
    }
    if (!this.grounded) {
      this.vy -= G * dt;
      this.y += this.vy * dt;
      // (short of the far side of a crevasse, below its edge: she's into the crevasse wall, and down)
      if (under !== null && this.y < under - 0.6 && this.y < base(this.s) - 0.5) { this.events.push({ type: 'fall' }); return this.events; }
      if (under !== null && this.y <= under) {
        if (this.vy < -9) this.events.push({ type: 'land', hard: true });
        else this.events.push({ type: 'land' });
        this.y = under; this.vy = 0; this.grounded = true; this.doubled = false; this.lastVy = 0;
      }
    }
    // Down a crevasse.
    if (this.y < base(this.s) - 5) { this.events.push({ type: 'fall' }); return this.events; }
    // Firs and rocks (a rock she clears if she's high enough over it).
    if (this.hurt <= 0) for (const q of this.near()) {
      const d = Math.hypot(this.x - q.x, this.s - q.s);
      if (d > q.r + 0.45) continue;
      if (q.h && this.y > base(q.s) + lift(q.x, q.s) + q.h) continue;
      this.hurt = 1.4;
      this.speed = R.hurtSpeed;
      const ax = (this.x - q.x) / (d || 1), as = (this.s - q.s) / (d || 1);
      this.x = q.x + ax * (q.r + 0.5); this.s = q.s + as * (q.r + 0.5);
      this.heading *= 0.3;
      this.events.push({ type: 'hit', rock: !!q.h });
      break;
    }
    // Coins, lantern posts, the secret, the end.
    for (const c of COINS) if (!this.got.has(c.id) && Math.abs(c.s - this.s) < 1.3 && Math.hypot(c.x - this.x, c.s - this.s, c.y - (this.y + 0.7)) < 1.4) { this.got.add(c.id); this.events.push({ type: 'coin', id: c.id }); }
    for (let i = this.cp + 1; i < CHECKPOINTS.length; i++) if (this.s > CHECKPOINTS[i].s) { this.cp = i; this.events.push({ type: 'checkpoint', i }); }
    if (!this.secret && Math.hypot(SECRET.x - this.x, SECRET.s - this.s, SECRET.y - (this.y + 0.7)) < 1.6) { this.secret = true; this.events.push({ type: 'secret' }); }
    if (!this.done && this.s >= FINISH.s) { this.done = true; this.events.push({ type: 'finish' }); }
    return this.events;
  }
  /** How fast the ground under her has been rising or falling (so she flies off a lip at that). */
  vyGround() { return this.lastVy ?? -this.speed * gradeAt(this.s); }
  near() { return [...TREES, ...ROCKS].filter((q) => Math.abs(q.s - this.s) < 3); }
}
