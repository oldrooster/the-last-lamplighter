// The Canopy Walk's rope bridges: they carry her, rotten planks drop, gusts push, snapped bridges topple.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim } from '../src/course.js';
import { Body, toWorld, toLocal, turn } from '../src/physics.js';
import { ROT, GUST, gustAt } from '../src/bridges.js';
import level from '../src/levels/canopyWalk.js';

const DT = 1 / 120;
const course = buildCourse(level);

/** Puts her k (0 to 1) along bridge b, standing still. */
function onBridge(b, k, sim) {
  const body = new Body(), [x, z] = toWorld(b.f, 0, -k * b.len);
  body.place(x, b.y0 + 0.3, z);
  for (let t = 0; t < 0.3; t += DT) { sim.update(DT, body); body.step(DT, { x: 0, z: 0 }, course); }
  return body;
}

test('she can stand on a swaying bridge, and it carries her as it sways', () => {
  const sim = new CourseSim(course), b = course.bridges[0], body = onBridge(b, 0.5, sim);
  for (let t = 0; t < 4; t += DT) { sim.update(DT, body); body.step(DT, { x: 0, z: 0 }, course); }
  assert.ok(body.grounded, 'she fell off');
  assert.ok(body.pos.y < b.y0 - 0.2, 'the middle of the bridge does not sag');
});

test('a rotten plank drops away soon after she stands on it, and comes back later', () => {
  const sim = new CourseSim(course), b = course.bridges.find((x) => x.planks.some((p) => p.rotten));
  const p = b.planks.find((q) => q.rotten), body = onBridge(b, p.k, sim);
  let fell = false;
  for (let t = 0; t < ROT.shake + 1; t += DT) { sim.update(DT, body); body.step(DT, { x: 0, z: 0 }, course); if (body.pos.y < b.y0 - 3) fell = true; }
  assert.ok(fell, 'she did not fall through the rotten plank');
  for (let t = 0; t < ROT.back + 1; t += DT) sim.update(DT, null);
  assert.equal(p.solid.off, false, 'the plank never came back');
});

test('running straight over a rotten patch is safe', () => {
  const sim = new CourseSim(course), b = course.bridges.find((x) => x.planks.some((p) => p.rotten));
  const body = onBridge(b, 0.02, sim), [fx, fz] = turn(b.f.yaw, 0, -1);
  for (let t = 0; t < b.len / 5; t += DT) { sim.update(DT, body); body.step(DT, { x: fx, z: fz }, course); }
  assert.ok(body.pos.y > b.y0 - 2, 'she fell through');
  assert.ok(toLocal(b.f, body.pos.x, body.pos.z)[1] < -b.len + 0.5, 'she did not get across');
});

test('a gust is warned of before it blows, and pushes her off if she just stands there', () => {
  const b = course.bridges.find((x) => x.gust), g = b.gust;
  const before = gustAt(g, g.every - g.phase + GUST.warn * 0.5);
  assert.ok(before.warn > 0 && before.blow === 0, 'no warning before the wind');
  const sim = new CourseSim(course), body = onBridge(b, 0.5, sim);
  let off = false;
  for (let t = 0; t < 20 && !off; t += DT) { sim.update(DT, body); body.step(DT, { x: 0, z: 0 }, course); off = body.pos.y < b.y0 - 3; }
  assert.ok(off, 'the gusts never pushed her off');
  // ...but the far side, where the wind comes from, has its rope rail: walking into the wind is safe.
  const sim2 = new CourseSim(course), body2 = onBridge(b, 0.5, sim2), [ix, iz] = turn(b.f.yaw, g.from, 0);
  for (let t = 0; t < 20; t += DT) { sim2.update(DT, body2); body2.step(DT, { x: ix * 0.3, z: iz * 0.3 }, course); }
  assert.ok(body2.pos.y > b.y0 - 2, 'leaning into the wind against the rail, she still fell');
});

test('a snapped bridge blocks the way until she reaches it, then topples across', () => {
  const sim = new CourseSim(course), s = course.snaps[0];
  assert.ok(s.planks.every((p) => p.solid.off), 'its planks are already across');
  const body = new Body(), [x, z] = toWorld(s.f, 0, 4);
  body.place(x, s.y + 0.05, z);
  const [fx, fz] = turn(s.f.yaw, 0, -1);
  for (let t = 0; t < 5; t += DT) { sim.update(DT, body); body.step(DT, { x: fx, z: fz }, course); }
  assert.ok(s.cut !== null, 'the rope was never cut');
  assert.ok(s.planks.every((p) => !p.solid.off), 'the bridge never came down across');
  assert.ok(toLocal(s.f, body.pos.x, body.pos.z)[1] < -s.len, 'she did not get across');
  sim.restart();
  assert.ok(s.cut === null && s.planks.every((p) => p.solid.off), 'restarting does not stand it back up');
});
