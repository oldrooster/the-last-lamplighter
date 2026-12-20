import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim, fastestTime, CRUMBLE } from '../src/course.js';
import { Body, jumpHeight, MOVE } from '../src/physics.js';
import wood from '../src/levels/whisperingWood.js';

const course = buildCourse(wood);

test('the Whispering Wood has coins, checkpoints, a finish and a secret', () => {
  assert.ok(course.coins.length >= 40, `${course.coins.length} coins`);
  assert.ok(course.checkpoints[0].start);
  assert.ok(course.checkpoints.length >= 4);
  assert.ok(course.finish && course.secret);
  assert.ok(course.logs.length && course.swings.length);
});

test('every gap and step can be jumped, and the secret cannot (yet)', () => {
  const high = jumpHeight(5);
  for (const p of wood.pieces) {
    if ('gap' in p && !('stones' in p)) assert.ok(p.gap <= 3.5, `gap ${p.gap}`);
    if ('stones' in p) assert.ok(p.gap <= 2.2, `stone gap ${p.gap}`);
    if ('path' in p && p.rise) assert.ok(p.rise <= high - 0.6, `step up ${p.rise}`);
  }
  const pillar = course.solids.find((s) => s.look === 'pillar'), below = course.secret.y - 1 - wood.pieces.find((p) => p.secret).secret.height;
  assert.ok(pillar.top - below > high + 1, 'the secret pillar is too high for a plain jump');
});

test('the target time is possible but not too easy', () => {
  const fastest = fastestTime(course);
  assert.ok(wood.parTime > fastest * 1.3, `par ${wood.parTime}, fastest ${fastest.toFixed(1)}`);
  assert.ok(wood.parTime < fastest * 2.5);
});

test('moving platforms move and report how far', () => {
  const c = buildCourse(wood), sim = new CourseSim(c), mover = c.solids.find((s) => s.motion && s.motion.from[2] !== s.motion.to[2]);
  const z = mover.min[2];
  sim.update(1, new Body());
  assert.notEqual(mover.min[2], z);
  assert.ok(Math.abs(mover.delta[2]) > 0);
});

test('a crumbling platform falls after she stands on it, and comes back', () => {
  const c = buildCourse(wood), sim = new CourseSim(c), s = c.solids.find((x) => x.crumble), b = new Body();
  b.grounded = true;
  b.on = s;
  sim.update(0.01, b);
  assert.equal(s.crumble.state, 'shake');
  b.on = null;
  b.grounded = false;
  for (let t = 0; t < CRUMBLE.shake + CRUMBLE.fall + 0.1; t += 0.05) sim.update(0.05, b);
  assert.ok(s.off);
  sim.reset();
  assert.ok(!s.off && s.crumble.state === 'still');
});

test('logs and swings hit her', () => {
  const c = buildCourse(wood), sim = new CourseSim(c), log = c.logs[0], b = new Body();
  const l = sim.logsOf(log)[0];
  b.place(log.x, log.y, l.z);
  assert.ok(sim.hazardAt(b));
  b.place(log.x, log.y + 2, l.z);
  assert.equal(sim.hazardAt(b), null, 'jumping over is safe');
  const w = sim.swingOf(c.swings[0]);
  b.place(w.x, w.y - 0.5, w.z);
  assert.ok(sim.hazardAt(b));
});

test('logs roll towards her and stay on their stretch of path', () => {
  const c = buildCourse(wood), sim = new CourseSim(c), log = c.logs[0];
  for (let t = 0; t < 20; t += 0.1) {
    sim.update(0.1, new Body());
    for (const l of sim.logsOf(log)) assert.ok(l.z >= log.far - 1e-9 && l.z <= log.near + 1e-9);
  }
  assert.ok(MOVE.speed > log.speed, 'she can outrun nothing, but can keep ahead of the logs');
});
