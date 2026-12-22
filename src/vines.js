// Vines to swing on, and the fog-possessed monkeys: the rules, no three.js (course.js uses these,
// and the tests run them).
//
// A vine hangs from a pivot high over a gap and swings to and fro along the path, a pendulum.
// Jump into one and Wren grabs it, slides down to its end, and swings, higher and higher up to a
// set height all by herself. Jump again to let go: she flies off the way she was swinging. Let go
// on the way up at the front of a swing to fly furthest.
//
// The monkeys: prowlers scamper from side to side across the path, hopping; throwers sit up in
// the trees beside it and lob balls of fog at her, with a ring on the path where each will land.

import { MOVE, toWorld, turn } from './physics.js';

export const VINE = {
  length: 6.2, // pivot to the vine's end
  above: 0.4, // the end of a still vine hangs this far above the path she jumps from
  hands: 1.5, // her hands are this far above her feet
  reach: 1.3, // how close her hands must come to a vine to grab it
  idle: 0.5, // how far a vine sways on its own (radians from straight down)
  amp: 0.95, // how high she swings once she has hold
  pump: 1.6, // how quickly she builds up (or loses) swing, in radians a second, a second
  slide: 3.5, // how fast she slides down to the end, m/s
  grip: 0.3, // she holds on this far above the end
  letGo: 3.2, // a little hop upwards as she lets go
  push: 1.0, // and forwards
  again: 0.5, // seconds before she can grab the same vine again
};

export const MONKEY = { r: 0.5, tall: 0.85, speed: 2.3, perch: 4.2, range: 15, wind: 0.6, every: 2.7 };
export const BALL = { r: 0.36, flight: 1.15, lob: 1.6, lead: 0.35 };

/** Which way along the path is forwards, for a vine (world {x, z}). */
const ahead = (v) => { const [x, z] = turn(v.f.yaw, 0, -1); return { x, z }; };

/** A point down a vine: `r` metres from its pivot, at swing angle `a` (world). */
export function vinePoint(v, a, r) {
  const [x, z] = toWorld(v.f, 0, v.lz - r * Math.sin(a));
  return { x, y: v.y - r * Math.cos(a), z };
}

/** Where her feet are when her hands are `r` down the vine at angle `a`: she hangs along it. */
export const feetAt = (v, a, r) => vinePoint(v, a, r + VINE.hands);

/**
 * One step of a pendulum `s` ({ a, w }: angle, and how fast it is turning), `r` long, building
 * up or dying down towards swinging `target` radians either side.
 */
export function swingStep(s, r, target, dt) {
  const g = MOVE.gravity;
  // How high this swing would reach, from how fast it is moving and where it is.
  const top = Math.acos(Math.max(-1, Math.min(1, Math.cos(s.a) - (r * s.w * s.w) / (2 * g))));
  const dir = s.w >= 0 ? 1 : -1;
  if (top < target - 0.01) s.w += dir * VINE.pump * dt;
  else if (top > target + 0.03) s.w -= dir * VINE.pump * 0.6 * dt;
  s.w -= (g / r) * Math.sin(s.a) * dt;
  s.a = Math.max(-1.35, Math.min(1.35, s.a + s.w * dt));
}

/** A vine at rest: swaying gently, each a little out of step with the others. */
export function stillVine(v) {
  v.a = -VINE.idle * Math.cos(v.phase);
  v.w = Math.sqrt(Math.max(0, (2 * MOVE.gravity / v.L) * (Math.cos(v.a) - Math.cos(VINE.idle)))) * (Math.sin(v.phase) >= 0 ? 1 : -1);
  v.cool = 0;
}

/** Is she close enough to grab vine `v`? Returns how far down it her hands are, or null. */
export function reachFor(v, pos) {
  const hx = pos.x, hy = pos.y + VINE.hands, hz = pos.z, f = ahead(v);
  const dx = f.x * Math.sin(v.a), dy = -Math.cos(v.a), dz = f.z * Math.sin(v.a); // down the vine
  const [px, pz] = toWorld(v.f, 0, v.lz);
  const s = Math.max(1.2, Math.min(v.L, (hx - px) * dx + (hy - v.y) * dy + (hz - pz) * dz));
  const cx = px + dx * s, cy = v.y + dy * s, cz = pz + dz * s;
  return Math.hypot(hx - cx, hy - cy, hz - cz) < VINE.reach ? s : null;
}

/** Her speed along the swing, as the pendulum's turning speed at radius r. */
export function grabSpin(v, vel, r) {
  const f = ahead(v), tf = Math.cos(v.a), ty = Math.sin(v.a); // the way the end moves as the angle grows
  return ((vel.x * f.x + vel.z * f.z) * tf + vel.y * ty) / r;
}

/** Her velocity as she lets go, at angle a, radius r, turning at w: along the swing, plus a hop. */
export function flingOff(v, a, r, w) {
  const f = ahead(v), speed = (r + VINE.hands / 2) * w;
  const along = speed * Math.cos(a) + (w > 0 ? VINE.push : 0);
  return { x: f.x * along, y: speed * Math.sin(a) + VINE.letGo, z: f.z * along };
}

/**
 * A prowling monkey now: where it is (world), and which way it faces (-1, 0, 1). It scampers from
 * side to side across the path, or (`along`, in a game seen from the side) back and forth along it;
 * `spin` is how far to turn it from facing back down the path.
 */
export function prowlAt(m, t) {
  const w = (m.speed ?? MONKEY.speed) / m.half, s = Math.sin(w * t + m.phase), u = Math.max(-1, Math.min(1, s * 1.3));
  const moving = Math.abs(u) < 1, face = moving ? Math.sign(Math.cos(w * t + m.phase)) : 0;
  const [x, z] = m.along ? toWorld(m.f, 0, m.lz + m.half * u) : toWorld(m.f, m.half * u, m.lz);
  // (along the path: facing the way it runs, or out at the camera while it waits)
  const spin = m.along ? (face < 0 ? Math.PI : face > 0 ? 0 : Math.PI / 2) : face * Math.PI / 2;
  return { x, y: m.y + (moving ? Math.abs(Math.sin(w * t * 3 + m.phase)) * 0.3 : 0), z, face, spin };
}

/** A fog ball in flight, k (0 to 1) of the way along: a lob from the monkey to the ring. */
export function ballAt(b) {
  const k = Math.min(1, b.t / BALL.flight);
  return { x: b.x0 + (b.tx - b.x0) * k, y: b.y0 + (b.ty - b.y0) * k + 4 * BALL.lob * k * (1 - k), z: b.z0 + (b.tz - b.z0) * k };
}
