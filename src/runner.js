// The rules of a three-lane run (the Rumbling Cave, the Log Flume, the Runaway Mine). No three.js in here, so it
// can be unit tested. The run goes from z = 0 towards -z. A level can change any of DASH's numbers
// with `dash: { speed: 9 }`: the Log Flume is a little faster than the cave.
import { MOVE } from './physics.js';

export const LANES = [-1.7, 0, 1.7];
export const DASH = {
  speed: 8, // running speed, metres a second
  boost: 13, // speed on a boost
  boostTime: 3, // seconds a boost lasts
  stumble: 1, // seconds she runs slowly after a knock
  slow: 0.45, // how slow, as a share of her speed
  laneTime: 0.16, // seconds to move one lane over
  gap: 9, // how far behind the boulder starts
  caught: 2, // the boulder catches her this close, and the run starts again
  safe: 1.5, // seconds she can't be hurt again after a knock
  chase: true, // false: nothing chases her (the river is challenge enough), only hearts end the run
  tall: 2.8, // how high a tall rock (T) stands: jump clear over it (a double jump, mostly) and it can't touch her
};
/** The secret's perches: little platforms over a lane, one after another, each higher (`ledges`: how much). */
export const PERCH = { len: 7, gap: 2.4, half: 0.85, thick: 0.35 };
const HEAD = 1.5; // (how tall she is, for bumping her head) // (long: at a run, a double jump carries her a good way before she comes down on the next)
const LOW = 0.75, PIT = 2.6, DEPTH = { L: 0.8, T: 1.2, B: 3, P: PIT, U: 0.6 };
/** A low beam (U) knocks her if she is this high or more going under it: stay down. */
export const DUCK = 0.3;

/** Turns a level's rows into things in the tunnel. */
export function buildDash(level) {
  const things = [], coins = [], at = (i) => -(level.lead + i * level.spacing);
  level.rows.forEach((row, i) => {
    [...row].forEach((ch, lane) => {
      const z = at(i);
      if (ch === 'o') for (let k = 0; k < 3; k++) coins.push({ lane, x: LANES[lane], y: 0.9, z: z + 1.6 - k * 1.6 });
      else if (DEPTH[ch]) things.push({ kind: ch, lane, x: LANES[lane], near: z + DEPTH[ch] / 2, far: z - DEPTH[ch] / 2 });
    });
  });
  const s = level.secret, length = level.lead + (level.rows.length - 1) * level.spacing + level.tail;
  // Side tracks: from just before row a to just after row b the three tracks part, and she can't
  // change from one to another until they come back together.
  const splits = (level.splits ?? []).map(([a, b]) => ({ a, b, from: at(a) + level.spacing * 0.55, to: at(b) - level.spacing * 0.45 }));
  // The secret: up a stair of perches over its lane (`ledges`), or simply high up (`height`).
  const perches = [];
  if (s.ledges) {
    let top = 0, near = at(s.row);
    // (longer on the faster runs, so there's room to land and take off again at speed)
    const len = PERCH.len * Math.max(1, (level.dash?.speed ?? DASH.speed) / DASH.speed);
    for (const rise of s.ledges) { top += rise; perches.push({ lane: s.lane, x: LANES[s.lane], near, far: near - len, top }); near -= len + PERCH.gap; }
  }
  const last = perches.at(-1);
  const secret = last ? { x: last.x, y: last.top + 1, z: (last.near + last.far) / 2 } : { x: LANES[s.lane], y: s.height, z: at(s.row) };
  return { level, things, coins, length, splits, perches, secret };
}

/** Wren's run: lanes, jumping, holes, the boulder. `update` takes { lane: -1|0|1 (a press), jump, held }. */
export class DashSim {
  constructor(dash) { this.dash = dash; this.cfg = { ...DASH, ...dash.level.dash }; this.reset(); }

  reset() {
    Object.assign(this, {
      z: 0, x: 0, y: 0, vy: 0, lane: 1, grounded: true, coyote: 0, buffer: 0, airLeft: 0, held: false,
      boost: 0, stumble: 0, safe: 0, boulder: this.cfg.gap, time: 0, done: false, falling: false,
    });
    this.hit = new Set();
    for (const c of this.dash.coins) c.got = false;
  }

  get speed() { const c = this.cfg; return (this.boost > 0 ? c.boost : c.speed) * (this.stumble > 0 ? c.slow : 1); }
  /** How far behind her the boulder is. */
  get gap() { return this.boulder; }

  /** The top of the highest perch under (x, z) that is no higher than y, if any. */
  perchUnder(x, z, y) {
    let best = -Infinity;
    for (const p of this.dash.perches) if (z <= p.near && z >= p.far && Math.abs(x - p.x) < PERCH.half && p.top <= y + 0.05 && p.top > best) best = p.top;
    return best;
  }

  /** Whether there is floor under (x, z). */
  floorAt(x, z) {
    for (const t of this.dash.things) if (t.kind === 'P' && z < t.near && z > t.far && Math.abs(x - t.x) < 0.85) return false;
    return true;
  }

  pressJump() { this.held = true; this.buffer = MOVE.buffer; }
  releaseJump() { this.held = false; if (this.vy > 0) this.vy *= MOVE.cut; }
  /** On side tracks, apart: no changing track. */
  get locked() { return this.dash.splits.some((p) => this.z < p.from && this.z > p.to); }
  move(dir) { if (this.locked) return false; this.lane = Math.max(0, Math.min(2, this.lane + dir)); return true; }

  /** One step of `dt` seconds. Returns what happened: { jumped, landed, coin, boost, hurt, fell, caught, finished }. */
  update(dt) {
    const e = {};
    if (this.done) return e;
    this.time += dt;
    for (const k of ['boost', 'stumble', 'safe', 'buffer', 'coyote']) this[k] = Math.max(0, this[k] - dt);

    // Forwards, and across towards her lane.
    const sp = this.speed, before = this.z;
    this.z -= sp * dt;
    const want = LANES[this.lane], step = (1.7 / this.cfg.laneTime) * dt;
    this.x += Math.max(-step, Math.min(step, want - this.x));

    // Up and down: the ground (unless there's a hole), or a perch under her.
    const floor = Math.max(this.falling || !this.floorAt(this.x, this.z) ? -Infinity : 0, this.falling ? -Infinity : this.perchUnder(this.x, this.z, this.y));
    if (this.grounded && this.y > floor + 0.01) this.grounded = false; // (ran off the end of a perch)
    if (this.grounded && floor > -Infinity) this.coyote = MOVE.coyote;
    if (this.buffer > 0 && (this.grounded || this.coyote > 0) && !this.falling) {
      this.vy = MOVE.jump; this.grounded = false; this.coyote = 0; this.buffer = 0; e.jumped = true;
      this.airLeft = MOVE.airJumps;
    } else if (this.buffer > 0 && !this.grounded && this.airLeft > 0 && !this.falling) {
      this.vy = MOVE.jump2; this.buffer = 0; this.airLeft--; e.jumped = e.airJump = true; // a second jump, with the Boots
    }
    if (!this.grounded || floor < 0) {
      this.grounded = false;
      this.vy -= MOVE.gravity * (this.vy < 0 ? MOVE.fall : 1) * dt;
      if (MOVE.glide && this.held && this.vy < 0) this.vy = Math.max(this.vy, -MOVE.glideFall); // (Hazel's brooch: her cloak catches the air)
      const head = this.y + HEAD;
      this.y += this.vy * dt;
      // (jumping up under a perch, she bumps her head on it)
      if (this.vy > 0) for (const p of this.dash.perches) {
        const under = p.top - PERCH.thick;
        if (this.z <= p.near && this.z >= p.far && Math.abs(this.x - p.x) < PERCH.half && head <= under && this.y + HEAD > under) { this.y = under - HEAD; this.vy = 0; }
      }
      if (this.y <= floor) { e.landed = -this.vy; this.y = floor; this.vy = 0; this.grounded = true; }
    }
    if (this.y < -0.4) this.falling = true;
    if (this.y < -4) {
      // Down a hole: lose a heart and pop up just past it.
      e.fell = true;
      this.falling = false;
      const hole = this.dash.things.find((t) => t.kind === 'P' && this.z < t.near + 1 && this.z > t.far - 1 && Math.abs(this.x - t.x) < 1);
      this.z = (hole ? hole.far : this.z) - 0.5;
      this.y = 0; this.vy = 0; this.grounded = true;
      this.knock();
    }

    // Things in the way, and boosts.
    for (const t of this.dash.things) {
      if (t.kind === 'P' || this.z > t.near + 0.3 || this.z < t.far - 0.3 || Math.abs(this.x - t.x) > 0.85 + MOVE.radius * 0.6) continue;
      if (this.y > 2.6 && this.perchUnder(this.x, this.z, this.y) > 0) continue; // (up on the secret's perches, over it all)
      if (t.kind === 'B') {
        if (this.grounded && this.boost < this.cfg.boostTime - 0.2) { this.boost = this.cfg.boostTime; e.boost = true; }
      } else if (!this.hit.has(t) && ((t.kind === 'T' && this.y < this.cfg.tall - 0.1) || (t.kind === 'U' ? this.y > DUCK : this.y < LOW - 0.1)) && this.safe <= 0) {
        this.hit.add(t);
        e.hurt = true;
        this.knock();
      }
    }

    // Coins.
    e.coin = [];
    this.dash.coins.forEach((c, i) => {
      if (!c.got && Math.abs(c.z - this.z) < 0.8 && Math.abs(c.x - this.x) < 0.8 && Math.abs(c.y - (this.y + 0.7)) < 1) { c.got = true; e.coin.push(i); }
    });

    // The boulder rolls at her running speed, and catches up faster when far behind.
    if (!this.cfg.chase) { if (-this.z >= this.dash.length) { this.done = true; e.finished = true; } return e; }
    const ran = before - this.z, roll = this.cfg.speed * dt + Math.max(0, this.boulder - this.cfg.gap) * 0.8 * dt;
    this.boulder += ran - roll;
    if (this.boulder < this.cfg.caught) {
      // It catches her (even straight after a knock): the run is over and starts again.
      this.boulder = this.cfg.caught;
      this.done = true;
      e.caught = true;
      return e;
    }

    if (-this.z >= this.dash.length) { this.done = true; e.finished = true; }
    return e;
  }

  knock() { this.stumble = this.cfg.stumble; this.safe = this.cfg.safe; this.boost = 0; }
}
