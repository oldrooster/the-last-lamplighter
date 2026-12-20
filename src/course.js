// Turns a level's list of pieces into platforms, coins and hazards, and runs the
// things that move. No three.js in here, so it can be unit tested.
//
// The path runs from z = 0 towards -z. x is left/right, y is up.

import { MOVE } from './physics.js';

const STONE = 1.7, MOVER = 2.4, FALLER = 1.9, FALLER_GAP = 0.7;
export const LOG_RADIUS = 0.5;
export const SWING = { length: 3.6, weight: 0.55, period: 2.6, amp: 1.05 };
export const CRUMBLE = { shake: 0.55, fall: 1.6, back: 4 };

export function buildCourse(level) {
  const W = level.width ?? 4.6;
  const c = { solids: [], coins: [], logs: [], swings: [], checkpoints: [], trees: [], secret: null, finish: null, length: 0 };
  let z = 0, y = 0, lowest = 0;
  const x = 0;

  const box = (x0, x1, top, z0, z1, extra = {}) => {
    const s = { kind: 'box', min: [x0, top - 3, Math.min(z0, z1)], max: [x1, top, Math.max(z0, z1)], ...extra };
    c.solids.push(s);
    lowest = Math.min(lowest, top);
    return s;
  };
  const ground = (len, w = W) => box(x - w / 2, x + w / 2, y, z, z - len, { look: 'path' });
  const coinLine = (n, len) => {
    for (let i = 0; i < n; i++) c.coins.push({ x, y: y + 1, z: z - ((i + 0.5) * len) / n });
  };
  const coinArc = (n, len, y0, y1) => {
    for (let i = 0; i < n; i++) {
      const t = (i + 1) / (n + 1);
      c.coins.push({ x, y: y0 + (y1 - y0) * t + 1 + 1.6 * Math.sin(Math.PI * t), z: z - t * len });
    }
  };
  const trees = (len) => {
    // Big trees stand on rock columns either side of the path, every few metres.
    for (let d = 2; d < len; d += 4.5) {
      for (const side of [-1, 1]) c.trees.push({ x: side * (W / 2 + 4.5 + ((d * 7.3) % 2.5)), z: z - d, y: y - 1.5, seed: c.trees.length });
    }
  };

  for (const p of level.pieces) {
    if ('start' in p) {
      ground(p.start);
      c.checkpoints.push({ x, y, z: z - 3, start: true });
      trees(p.start);
      z -= p.start;
    } else if ('path' in p) {
      y += p.rise ?? 0;
      ground(p.path, p.width);
      if (p.coins) coinLine(p.coins, p.path);
      if (p.logs) c.logs.push({ x, y, near: z, far: z - p.path, width: W - 0.2, every: p.logs.every, speed: p.logs.speed });
      if (p.swings) {
        for (let i = 0; i < p.swings; i++) {
          c.swings.push({ x, y: y + SWING.length + 1.1, z: z - ((i + 0.5) * p.path) / p.swings, phase: i * 2.1 });
        }
      }
      trees(p.path);
      z -= p.path;
    } else if ('gap' in p && !('stones' in p)) {
      const y0 = y;
      y += p.rise ?? 0;
      if (p.coins) coinArc(p.coins, p.gap, y0, y);
      z -= p.gap;
    } else if ('stones' in p) {
      const gap = p.gap ?? 1.5;
      for (let i = 0; i < p.stones; i++) {
        z -= gap;
        const sx = x + (i % 2 ? 1 : -1) * (p.zig ?? 0);
        c.solids.push({ kind: 'box', min: [sx - STONE / 2, y - 3, z - STONE], max: [sx + STONE / 2, y, z], look: 'stone' });
        if (p.coins && i < p.coins) c.coins.push({ x: sx, y: y + 1, z: z - STONE / 2 });
        z -= STONE;
      }
      z -= gap;
    } else if ('mover' in p) {
      const near = z - MOVER / 2 - 0.3, far = z - p.mover + MOVER / 2 + 0.3;
      c.solids.push(platform(x, y, near, MOVER, { from: [x, y, near], to: [x, y, far], period: p.period ?? 5.5 }));
      if (p.coins) coinArc(p.coins, p.mover, y, y);
      z -= p.mover;
    } else if ('lift' in p) {
      const at = z - p.lift / 2;
      c.solids.push(platform(x, y, at, MOVER, { from: [x, y - 0.2, at], to: [x, y + p.rise, at], period: p.period ?? 5 }));
      z -= p.lift;
      y += p.rise;
      lowest = Math.min(lowest, y);
    } else if ('fallers' in p) {
      for (let i = 0; i < p.fallers; i++) {
        z -= FALLER_GAP;
        const s = { kind: 'box', min: [x - FALLER / 2, y - 0.6, z - FALLER], max: [x + FALLER / 2, y, z], look: 'faller', crumble: { state: 'still', t: 0, home: y } };
        c.solids.push(s);
        if (p.coins && i < p.coins) c.coins.push({ x, y: y + 1, z: z - FALLER / 2 });
        z -= FALLER;
      }
      z -= FALLER_GAP;
    } else if ('checkpoint' in p) {
      c.checkpoints.push({ x, y, z: z - 0.5 });
    } else if ('secret' in p) {
      const side = p.secret.side ?? 5, top = y + (p.secret.height ?? 4.4);
      c.solids.push({ kind: 'cyl', x: x + side, z: z + 2, r: 1.1, bottom: y - 12, top, look: 'pillar' });
      c.secret = { x: x + side, y: top + 1, z: z + 2 };
    } else if ('finish' in p) {
      ground(12, W + 3);
      c.finish = { x, y, z: z - 6 };
      trees(12);
      z -= 12;
    }
  }
  c.length = -z;
  c.killY = lowest - 7;
  return c;
}

function platform(x, y, z, size, motion) {
  return { kind: 'box', min: [x - size / 2, y - 0.5, z - size / 2], max: [x + size / 2, y, z + size / 2], look: 'mover', motion, delta: [0, 0, 0], size };
}

/** Runs everything on a course that moves, and says when Wren touches a hazard. */
export class CourseSim {
  constructor(course) {
    this.course = course;
    this.t = 0;
  }

  /** Put crumbled platforms back, after a fall or a restart. */
  reset() {
    for (const s of this.course.solids) if (s.crumble) this.#restore(s);
  }

  update(dt, body) {
    this.t += dt;
    for (const s of this.course.solids) {
      if (s.motion) this.#move(s);
      if (s.crumble) this.#crumble(s, dt, body);
    }
  }

  #move(s) {
    const { from, to, period } = s.motion, k = (1 - Math.cos((this.t / period) * Math.PI * 2)) / 2, h = s.size / 2;
    const at = [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * k);
    const old = [(s.min[0] + s.max[0]) / 2, s.max[1], (s.min[2] + s.max[2]) / 2];
    s.delta = [at[0] - old[0], at[1] - old[1], at[2] - old[2]];
    s.min = [at[0] - h, at[1] - 0.5, at[2] - h];
    s.max = [at[0] + h, at[1], at[2] + h];
  }

  #crumble(s, dt, body) {
    const c = s.crumble;
    c.t += dt;
    if (c.state === 'still' && body.grounded && body.on === s) { c.state = 'shake'; c.t = 0; }
    else if (c.state === 'shake' && c.t > CRUMBLE.shake) { c.state = 'fall'; c.t = 0; c.speed = 0; }
    else if (c.state === 'fall') {
      c.speed += 20 * dt;
      s.delta = [0, -c.speed * dt, 0];
      s.min[1] -= c.speed * dt;
      s.max[1] -= c.speed * dt;
      if (c.t > CRUMBLE.fall) { s.off = true; s.delta = null; }
      if (c.t > CRUMBLE.back) this.#restore(s);
    }
  }

  #restore(s) {
    const c = s.crumble;
    s.max[1] = c.home;
    s.min[1] = c.home - 0.6;
    s.off = false;
    s.delta = null;
    Object.assign(c, { state: 'still', t: 0, speed: 0 });
  }

  /** Where each rolling log is: [{ z, y, spin }] (only logs on the path). */
  logsOf(log) {
    const len = log.near - log.far, gap = log.every * log.speed, out = [];
    const n = Math.ceil(len / gap) + 1;
    for (let i = 0; i < n; i++) {
      const s = (this.t * log.speed + i * gap) % (n * gap);
      if (s <= len) out.push({ z: log.far + s, y: log.y + LOG_RADIUS, spin: s / LOG_RADIUS });
    }
    return out;
  }

  /** Where a swinging lantern's weight is now. */
  swingOf(sw) {
    const a = SWING.amp * Math.sin((this.t / SWING.period) * Math.PI * 2 + sw.phase);
    return { angle: a, x: sw.x + SWING.length * Math.sin(a), y: sw.y - SWING.length * Math.cos(a), z: sw.z };
  }

  /** The hazard Wren is touching, if any, with the direction to knock her: { dx, dz }. */
  hazardAt(body) {
    const p = body.pos, r = MOVE.radius, c = this.course;
    for (const log of c.logs) {
      if (Math.abs(p.x - log.x) > log.width / 2 + r) continue;
      for (const l of this.logsOf(log)) {
        // Seen from the side, the log is a circle: is she inside it, counting her width?
        const dz = p.z - l.z, top = Math.max(p.y, Math.min(p.y + MOVE.height, l.y)), dy = top - l.y;
        if (dz * dz + dy * dy < (LOG_RADIUS + r) ** 2) return { dx: 0, dz: 1 };
      }
    }
    for (const sw of c.swings) {
      const w = this.swingOf(sw), cy = Math.max(p.y, Math.min(p.y + MOVE.height, w.y));
      const dx = p.x - w.x, dy = cy - w.y, dz = p.z - w.z;
      if (dx * dx + dy * dy + dz * dz < (SWING.weight + r) ** 2) return { dx: Math.sign(dx) || 1, dz: 0.4 };
    }
    return null;
  }
}

/** The fastest a perfect run could be: the whole length at full speed. */
export const fastestTime = (course) => course.length / MOVE.speed;
