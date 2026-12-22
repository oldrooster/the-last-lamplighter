// The Vine Swing: every vine can be swung across without perfect timing, every coin on a vine
// can be swung through, and the fog-possessed monkeys only hurt her if she lets them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim, nearestOnPath } from '../src/course.js';
import { Body, MOVE, turn, toWorld } from '../src/physics.js';
import { VINE, MONKEY, BALL } from '../src/vines.js';
import level from '../src/levels/vineSwing.js';

const DT = 1 / 120;
const course = buildCourse(level);

/** The way along the path at distance d (world direction {x, z}), and the point there. */
function along(d) {
  const sp = course.spine.reduce((a, s) => (Math.abs(s.dist - d) < Math.abs(a.dist - d) ? s : a));
  const [x, z] = turn(sp.yaw, 0, -1);
  return { sp, dir: { x, z } };
}

/** The pickup test main.js uses. */
const near = (body, c, r = 0.95) => {
  const dx = body.pos.x - c.x, dz = body.pos.z - c.z, dy = body.pos.y + 0.7 - c.y;
  return dx * dx + dz * dz + dy * dy * 0.5 < r * r;
};

/**
 * From the deck before vine `first`'s gorge, waits for it to swing back, leaps at it, and lets go
 * of each vine in the gorge when its angle passes `release` on the way forwards. Says whether she
 * lands safely on the far side.
 */
function cross(first, release) {
  const sim = new CourseSim(course), body = new Body();
  const { sp, dir } = along(first.from - 2.5);
  body.place(sp.x, sp.y + 0.05, sp.z);
  let t = 0, leapt = false, grabs = 0, was = first.a;
  const last = course.vines.find((v) => v.from === first.from && v.chain === v.of - 1);
  while (t < 15) {
    sim.update(DT, body);
    if (sim.hold) {
      sim.swing(DT, body);
      const v = sim.hold.vine;
      if (v.w > 0 && v.a >= release) sim.letGo(body);
    } else {
      // (set off just as the vine swings back past -0.25, not part way through a swing)
      if (!leapt && was >= -0.25 && first.a < -0.25 && first.w < 0) leapt = true;
      was = first.a;
      const at = course.spine[nearestOnPath(course, body.pos.x, body.pos.z)];
      if (leapt && body.grounded && at.dist > first.from - 0.4 && at.dist < first.from) body.pressJump();
      body.step(DT, leapt ? dir : { x: 0, z: 0 }, course);
      if (sim.grab(body)) grabs++;
      if (body.grounded && at.dist > last.to + 0.3) return { ok: grabs === first.of };
    }
    if (body.pos.y < course.killY) return { ok: false };
    t += DT;
  }
  return { ok: false };
}

test('every vine can be swung across, letting go anywhere over a wide part of the swing', () => {
  for (const v of course.vines.filter((x) => x.chain === 0)) {
    const ok = [];
    for (let r = 0.2; r <= 0.95; r += 0.05) if (cross(v, r).ok) ok.push(r);
    assert.ok(ok.length >= 7, `the vine at ${v.from} m only works letting go at ${ok.map((r) => r.toFixed(2)).join(', ')}`);
  }
});

test('swinging on a vine carries her through all of its coins', () => {
  for (const v of course.vines) {
    const sim = new CourseSim(course), body = new Body(), got = new Set();
    // Grab it as it swings back towards the deck, then just hang on for two swings.
    v.a = -0.45; v.w = -0.1;
    sim.hold = { vine: v, r: 3.5 };
    for (let t = 0; t < 7; t += DT) {
      sim.update(DT, body);
      sim.swing(DT, body);
      for (const i of v.coins) if (near(body, course.coins[i])) got.add(i);
    }
    assert.equal(got.size, v.coins.length, `the vine at ${v.from} m: ${got.size} of ${v.coins.length} coins`);
  }
});

test('a prowling monkey hurts her if she runs into it, not if she jumps over it', () => {
  const sim = new CourseSim(course), m = course.monkeys.find((x) => x.kind === 'prowl');
  const at = sim.monkeyOf(m), body = new Body(at.x, at.y, at.z);
  assert.ok(sim.hazardAt(body), 'running into it');
  body.pos.y = at.y + MONKEY.tall + 0.1;
  assert.equal(sim.hazardAt(body), null, 'jumping over it');
  assert.ok(MONKEY.tall < 2, 'low enough to jump over');
  // It never fills the whole path: there is always room to slip past on one side.
  for (let t = 0; t < 10; t += 0.05) {
    sim.t = t;
    const k = sim.monkeyOf(m), b = new Body();
    let room = 0;
    for (let x = -course.width / 2 + MOVE.radius; x <= course.width / 2 - MOVE.radius; x += 0.1) {
      const [wx, wz] = toWorld(m.f, x, m.lz);
      Object.assign(b.pos, { x: wx, y: m.y, z: wz });
      room = sim.hazardAt(b) ? 0 : room + 0.1;
      if (room > 1.2) break;
    }
    assert.ok(room > 1.2, `no way past at t = ${t.toFixed(2)} (monkey at ${k.x.toFixed(1)}, ${k.z.toFixed(1)})`);
  }
});

test('a throwing monkey\'s fog lands where she stood: standing still is a hit, moving on is safe', () => {
  const m = course.monkeys.find((x) => x.kind === 'throw');
  const run = (dodge) => {
    const sim = new CourseSim(course), { sp } = along(0), body = new Body();
    // Stand on the path near the monkey.
    const spot = course.spine.reduce((a, s) => (Math.hypot(s.x - m.x, s.z - m.z) < Math.hypot(a.x - m.x, a.z - m.z) ? s : a), sp);
    body.place(spot.x, spot.y, spot.z);
    body.grounded = true;
    for (let t = 0; t < 4; t += DT) {
      sim.update(DT, body);
      if (dodge && sim.balls.length && sim.balls[0].t < DT * 2) body.pos.x += 1.6; // (step aside as it is thrown)
      if (sim.hazardAt(body)) return true;
    }
    return false;
  };
  assert.ok(run(false), 'standing still, the fog hits her');
  assert.equal(run(true), false, 'stepping aside, it misses');
  assert.ok(BALL.flight > 0.9, 'time to see it coming');
});

test('nobody throws at her while she swings, and once the lantern is lit the monkeys are harmless', () => {
  const sim = new CourseSim(course), m = course.monkeys.find((x) => x.kind === 'throw'), body = new Body(m.x, m.y - MONKEY.perch, m.z);
  sim.hold = { vine: course.vines[0], r: 4 };
  for (let t = 0; t < 4; t += DT) sim.update(DT, body);
  assert.equal(sim.balls.length, 0);
  sim.hold = null;
  sim.free();
  for (let t = 0; t < 4; t += DT) sim.update(DT, body);
  assert.equal(sim.balls.length, 0);
  const p = course.monkeys.find((x) => x.kind === 'prowl'), at = sim.monkeyOf(p);
  assert.equal(sim.hazardAt(new Body(at.x, at.y, at.z)), null);
});

test('letting go keeps her speed through the air, and she can still steer', () => {
  const b = new Body(0, 10, 0), world = { solids: [], groundAt: () => -100 };
  b.vel.z = -9;
  b.coast = true;
  for (let i = 0; i < 30; i++) b.step(DT, { x: 0, z: 0 }, world);
  assert.ok(Math.abs(b.vel.z + 9) < 1e-9, 'no slowing down');
  for (let i = 0; i < 30; i++) b.step(DT, { x: 1, z: 0 }, world);
  assert.ok(b.vel.x > 0.5 && Math.hypot(b.vel.x, b.vel.z) <= 9 + 1e-9, 'steers, never faster');
  assert.ok(VINE.length > 5);
});
