// How Wren moves and jumps. No three.js in here, so it can be unit tested.
// Distances are metres, times seconds. y is up.
//
// The world is a list of solids plus, optionally, a ground height function:
//   { kind: 'box', min: [x, y, z], max: [x, y, z] }
//   A box can be turned: with `o: [x, z]` and `yaw`, min and max are measured from o in a
//   frame turned by yaw (radians, about y). That is how the path bends.
//   { kind: 'cyl', x, z, r, bottom, top }        (an upright cylinder, like a tree stump)
// A solid that moves sets `delta` ([dx, dy, dz] this frame) so Wren rides along on it.
// An upright cylinder that turns (a gear) sets `turnBy` (radians this frame, about its middle).
// A solid with `off: true` is ignored (a crumbled platform, an opened gate).

export const MOVE = {
  speed: 6.5, // running speed
  groundAccel: 55, // how quickly she gets up to speed, and stops
  airAccel: 30, // steering in the air
  jump: 11, // take-off speed: a held jump rises about 2.2 m
  gravity: 28,
  fall: 1.7, // gravity is stronger on the way down, which makes jumps feel snappy
  cut: 0.4, // letting go of jump early keeps this much of the upward speed
  coyote: 0.15, // a jump still works this long after running off an edge
  buffer: 0.18, // a jump pressed this long before landing still happens
  maxFall: 32,
  radius: 0.32,
  height: 1.45,
  step: 0.35, // walks up anything lower than this without jumping
  airJumps: 0, // jumps she can make in mid-air: 1 once she has Hazel's Boots (main.js sets it)
  glide: 0, // 1 once she has Hazel's swift brooch: holding jump on the way down, her cloak catches the air (main.js sets it)
  glideFall: 2.5, // how fast she sinks, gliding
  jump2: 11.5, // the mid-air jump's take-off speed: together, about 4.4 m
  slick: 0.22, // on wet rock (a solid with `slick: true`) she gets going and stops this much more slowly
};

/**
 * A frame is a place and a direction: { x, z, yaw }. In a frame, -z is forwards and +x is
 * to the right. yaw 0 faces -z in the world; a positive yaw turns to the left.
 */
export function toWorld(f, lx, lz) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw);
  return [f.x + lx * c + lz * s, f.z - lx * s + lz * c];
}
export function toLocal(f, x, z) {
  const c = Math.cos(f.yaw), s = Math.sin(f.yaw), dx = x - f.x, dz = z - f.z;
  return [dx * c - dz * s, dx * s + dz * c];
}
/** Turns a direction (not a place) from a frame into the world. */
export function turn(yaw, lx, lz) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return [lx * c + lz * s, -lx * s + lz * c];
}
const frameOf = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });

export const topOf = (s) => (s.kind === 'cyl' ? s.top : s.max[1]);
export const bottomOf = (s) => (s.kind === 'cyl' ? s.bottom : s.min[1]);

/** Does a circle of radius `r` at (x, z) overlap the solid seen from above? */
export function overlaps(s, x, z, r) {
  if (s.kind === 'cyl') return Math.hypot(x - s.x, z - s.z) < s.r + r;
  if (s.o) [x, z] = toLocal(frameOf(s), x, z);
  const dx = Math.max(s.min[0] - x, 0, x - s.max[0]), dz = Math.max(s.min[2] - z, 0, z - s.max[2]);
  return dx * dx + dz * dz < r * r;
}

/** The highest surface under (x, z) that is no higher than `limit`. */
export function floorBelow(world, x, z, limit, r = MOVE.radius * 0.75) {
  let y = world.groundAt ? world.groundAt(x, z) : -Infinity, on = null;
  if (y > limit) y = -Infinity;
  for (const s of world.solids) {
    if (s.off) continue;
    const t = topOf(s);
    if (t <= limit && t > y && overlaps(s, x, z, r)) { y = t; on = s; }
  }
  return { y, on };
}

/** Moves p sideways out of the solid, and stops any velocity into it. */
function pushOut(s, p, r, v) {
  let nx, nz;
  if (s.kind === 'cyl') {
    let dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz);
    const need = s.r + r;
    if (d >= need) return;
    if (d < 1e-6) { dx = 0; dz = 1; d = 1; }
    nx = dx / d; nz = dz / d;
    p.x = s.x + nx * need;
    p.z = s.z + nz * need;
  } else if (s.o) {
    // Work in the box's own frame, then turn the answer back.
    const f = frameOf(s), [lx, lz] = toLocal(f, p.x, p.z), [vx, vz] = turn(-s.yaw, v.x, v.z);
    const lp = { x: lx, z: lz }, lv = { x: vx, z: vz };
    pushOut({ ...s, o: null }, lp, r, lv);
    [p.x, p.z] = toWorld(f, lp.x, lp.z);
    [v.x, v.z] = turn(s.yaw, lv.x, lv.z);
    return;
  } else {
    const cx = Math.min(Math.max(p.x, s.min[0]), s.max[0]), cz = Math.min(Math.max(p.z, s.min[2]), s.max[2]);
    const dx = p.x - cx, dz = p.z - cz, d2 = dx * dx + dz * dz;
    if (d2 >= r * r) return;
    if (d2 > 1e-10) {
      const d = Math.sqrt(d2);
      nx = dx / d; nz = dz / d;
      p.x = cx + nx * r;
      p.z = cz + nz * r;
    } else {
      // The centre is inside: leave by the nearest face.
      const faces = [[p.x - s.min[0], -1, 0], [s.max[0] - p.x, 1, 0], [p.z - s.min[2], 0, -1], [s.max[2] - p.z, 0, 1]];
      faces.sort((a, b) => a[0] - b[0]);
      [, nx, nz] = faces[0];
      if (nx) p.x = nx < 0 ? s.min[0] - r : s.max[0] + r;
      else p.z = nz < 0 ? s.min[2] - r : s.max[2] + r;
    }
  }
  const into = v.x * nx + v.z * nz;
  if (into < 0) { v.x -= into * nx; v.z -= into * nz; }
}

export class Body {
  constructor(x = 0, y = 0, z = 0) {
    this.pos = { x, y, z };
    this.vel = { x: 0, y: 0, z: 0 };
    this.grounded = false;
    this.on = null; // the solid she is standing on
    this.air = 0; // seconds since she left the ground
    this.queued = 0; // time left on a buffered jump press
    this.held = false; // jump button is down
    this.jumping = false; // rising from a jump that can still be cut short
    this.airLeft = 0; // mid-air jumps left before she lands
    this.coast = false; // flung (off a vine): she keeps her speed through the air until she lands
  }

  place(x, y, z) {
    Object.assign(this.pos, { x, y, z });
    Object.assign(this.vel, { x: 0, y: 0, z: 0 });
    this.grounded = false;
    this.on = null;
    this.jumping = false;
    this.queued = 0;
    this.coast = false;
  }

  pressJump() { this.held = true; this.queued = MOVE.buffer; }
  releaseJump() { this.held = false; }

  /**
   * Advance by dt. `wish` is the direction she is being steered in, {x, z} with length up to 1.
   * Returns what happened: { jumped, landed (impact speed) }.
   */
  step(dt, wish, world) {
    const m = MOVE, p = this.pos, v = this.vel, events = {};

    // Ride whatever she is standing on.
    const d = this.grounded && this.on?.delta;
    if (d) { p.x += d[0]; p.y += d[1]; p.z += d[2]; }
    const spin = this.grounded && this.on?.turnBy;
    if (spin) {
      const s = this.on, c = Math.cos(spin), n = Math.sin(spin), dx = p.x - s.x, dz = p.z - s.z;
      p.x = s.x + dx * c - dz * n;
      p.z = s.z + dx * n + dz * c;
    }

    this.queued -= dt;
    this.air = this.grounded ? 0 : this.air + dt;
    if (this.grounded) this.airLeft = m.airJumps;

    // Run.
    if (this.grounded) this.coast = false;
    if (this.coast) {
      // Flung through the air: she can steer a little, and pull back, but never speeds up.
      const was = Math.hypot(v.x, v.z), k = m.airAccel * 0.45 * dt;
      v.x += wish.x * k;
      v.z += wish.z * k;
      const now = Math.hypot(v.x, v.z);
      if (now > was && now > 0) { v.x *= was / now; v.z *= was / now; }
    } else {
      const accel = (this.grounded ? m.groundAccel * (this.on?.slick ? m.slick : 1) : m.airAccel) * dt;
      let dx = wish.x * m.speed - v.x, dz = wish.z * m.speed - v.z;
      const change = Math.hypot(dx, dz);
      if (change > accel) { dx *= accel / change; dz *= accel / change; }
      v.x += dx;
      v.z += dz;
    }

    // Jump.
    if (this.queued > 0 && (this.grounded || this.air < m.coyote)) {
      v.y = m.jump;
      this.jumping = true;
      this.grounded = false;
      this.on = null;
      this.air = m.coyote;
      this.queued = 0;
      events.jumped = true;
    } else if (this.queued > 0 && !this.grounded && this.airLeft > 0) {
      // A second jump, in mid-air (with the Boots).
      v.y = m.jump2;
      this.jumping = true;
      this.airLeft--;
      this.queued = 0;
      events.jumped = events.airJump = true;
    }
    if (this.jumping && !this.held && v.y > 0) { v.y *= m.cut; this.jumping = false; }
    if (v.y <= 0) this.jumping = false;

    if (this.grounded) v.y = 0;
    else v.y = Math.max(-m.maxFall, v.y - m.gravity * (v.y > 0 ? 1 : m.fall) * dt);
    // Gliding: on the way down, jump held, she sinks slowly.
    this.gliding = !!m.glide && !this.grounded && this.held && v.y < -m.glideFall * 0.6;
    if (this.gliding) v.y = Math.max(v.y, -m.glideFall);

    // Sideways, in small steps so nothing thin can be run through.
    const steps = Math.max(1, Math.ceil((Math.hypot(v.x, v.z) * dt) / (m.radius * 0.5)));
    for (let i = 0; i < steps; i++) {
      p.x += (v.x * dt) / steps;
      p.z += (v.z * dt) / steps;
      for (const s of world.solids) {
        if (!s.off && topOf(s) > p.y + m.step && bottomOf(s) < p.y + m.height) pushOut(s, p, m.radius, v);
      }
    }

    // Up and down.
    const was = this.grounded, y = p.y + v.y * dt;
    if (v.y <= 0) {
      const floor = floorBelow(world, p.x, p.z, p.y + m.step);
      // On the ground she sticks to small drops and slopes rather than skipping off them.
      if (floor.y >= Math.min(y, was ? p.y - m.step : y)) {
        if (!was) events.landed = -v.y;
        p.y = floor.y;
        v.y = 0;
        this.grounded = true;
        this.on = floor.on;
        return events;
      }
    } else {
      let ceiling = Infinity;
      for (const s of world.solids) {
        const b = bottomOf(s);
        if (!s.off && b >= p.y + m.height - 0.05 && b < ceiling && overlaps(s, p.x, p.z, m.radius * 0.75)) ceiling = b;
      }
      if (y + m.height > ceiling) {
        p.y = ceiling - m.height;
        v.y = 0;
        this.jumping = false;
        this.grounded = false;
        this.on = null;
        return events;
      }
    }
    p.y = y;
    this.grounded = false;
    this.on = null;
    return events;
  }
}

/** How high a jump goes if the button is held for `hold` seconds (for tuning and tests). */
export function jumpHeight(hold, dt = 1 / 120) {
  const body = new Body(0, 0, 0), world = { solids: [], groundAt: () => 0 };
  body.step(dt, { x: 0, z: 0 }, world);
  body.pressJump();
  let top = 0;
  for (let t = 0; t < 3; t += dt) {
    if (t >= hold && body.held) body.releaseJump();
    body.step(dt, { x: 0, z: 0 }, world);
    top = Math.max(top, body.pos.y);
    if (t > 0.05 && body.grounded) break;
  }
  return top;
}

/** How high a held jump and then a held mid-air jump at the top of it go, with the Boots (for tests). */
export function doubleJumpHeight(dt = 1 / 120) {
  const keep = MOVE.airJumps;
  MOVE.airJumps = 1;
  const body = new Body(0, 0, 0), world = { solids: [], groundAt: () => 0 };
  body.step(dt, { x: 0, z: 0 }, world);
  body.pressJump();
  let top = 0, again = false;
  for (let t = 0; t < 4; t += dt) {
    if (!again && t > 0.1 && body.vel.y <= 0) { body.releaseJump(); body.pressJump(); again = true; }
    body.step(dt, { x: 0, z: 0 }, world);
    top = Math.max(top, body.pos.y);
    if (t > 0.05 && body.grounded) break;
  }
  MOVE.airJumps = keep;
  return top;
}
