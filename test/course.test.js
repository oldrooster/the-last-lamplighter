import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim, fastestTime, CRUMBLE } from '../src/course.js';
import { Body, jumpHeight, MOVE, toWorld, overlaps } from '../src/physics.js';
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
    if ('gap' in p && !('stones' in p)) assert.ok(p.gap <= 3, `gap ${p.gap}`);
    if ('stones' in p) assert.ok(p.gap <= 1.8, `stone gap ${p.gap}`);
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
  const [x, z] = toWorld(log.f, 0, l.z);
  b.place(x, log.y, z);
  assert.ok(sim.hazardAt(b));
  b.place(x, log.y + 2, z);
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

test('the path bends, and its bends have no holes', () => {
  const yaws = course.spine.map((p) => p.yaw);
  assert.ok(Math.max(...yaws) - Math.min(...yaws) > 0.8, 'it turns');
  // Every point along the middle of solid path has ground under it.
  const paths = course.solids.filter((s) => s.look === 'path');
  for (const sp of course.spine) {
    const onPath = paths.some((s) => overlaps(s, sp.x, sp.z, 0.01));
    const inGapPiece = !onPath;
    if (inGapPiece) continue;
    // Points a little to either side are covered too (no cracks on the outside of bends).
    for (const side of [-2.4, 2.4]) {
      const [x, z] = toWorld(sp, side, 0);
      assert.ok(paths.some((s) => overlaps(s, x, z, 0.01)), `crack at ${sp.dist.toFixed(1)} m`);
    }
  }
});

// --- The Old Mill ------------------------------------------------------------
import mill from '../src/levels/oldMill.js';
import { MILLSTONE } from '../src/course.js';

test('the Old Mill has a lever, gears, wheels, millstones, checkpoints, a finish and a secret', () => {
  const c = buildCourse(mill);
  assert.ok(c.lever && c.gears.length >= 6 && c.wheels.length >= 2 && c.sweeps.length >= 2);
  assert.ok(c.coins.length >= 40, `${c.coins.length} coins`);
  assert.ok(c.checkpoints.length >= 6 && c.finish && c.secret);
});

test('no floor of the mill runs over another with too little headroom', () => {
  const c = buildCourse(mill), sp = c.spine;
  for (let i = 0; i < sp.length; i++) {
    for (let j = i + 40; j < sp.length; j++) {
      const a = sp[i], b = sp[j];
      if (Math.hypot(a.x - b.x, a.z - b.z) < mill.width + 1.2) assert.ok(Math.abs(a.y - b.y) >= 4.6, `floors at ${a.dist.toFixed(0)} m and ${b.dist.toFixed(0)} m are too close`);
    }
  }
});

test('every jump in the mill can be made, the target time is fair, and the secret is out of reach', () => {
  const high = jumpHeight(5), c = buildCourse(mill);
  for (const p of mill.pieces) {
    if ('gap' in p && !('stones' in p) && !('gears' in p)) assert.ok(p.gap <= 3, `gap ${p.gap}`);
    if ('gears' in p || 'stones' in p) assert.ok((p.gap ?? 1) <= 1.8, `gap ${p.gap}`);
    if ('path' in p && p.rise) assert.ok(p.rise <= high - 0.6, `step up ${p.rise}`);
    if ('wheel' in p) assert.ok(p.wheel / 2 - 1.1 <= 2.2, 'the buckets come close enough to step on');
  }
  const fastest = fastestTime(c);
  assert.ok(mill.parTime > fastest * 1.3 && mill.parTime < fastest * 4, `par ${mill.parTime}, fastest ${fastest.toFixed(1)}`); // (more waiting for machinery than in the wood)
  const pillar = c.solids.find((s) => s.look === 'pillar'), floor = c.secret.y - 1 - mill.pieces.find((p) => p.secret).secret.height;
  assert.ok(pillar.top - floor > high + 1);
});

test('nothing in the mill moves until the lever is pulled', () => {
  const c = buildCourse(mill), sim = new CourseSim(c), gear = c.gears[0], bucket = c.wheels[0].buckets[0];
  const y = bucket.max[1];
  sim.update(2, new Body());
  assert.equal(gear.turnBy, 0);
  assert.equal(bucket.max[1], y);
  sim.power();
  sim.update(1, new Body());
  assert.notEqual(gear.turnBy, 0);
  assert.notEqual(bucket.max[1], y);
  sim.restart();
  assert.ok(!sim.powered);
});

test('a gear carries her round, and a coin rides it', () => {
  const c = buildCourse(mill), sim = new CourseSim(c), gear = c.gears[0], body = new Body();
  sim.power();
  body.place(gear.x + 1, gear.top + 0.01, gear.z);
  sim.update(1 / 120, body);
  body.step(1 / 120, { x: 0, z: 0 }, c);
  for (let i = 0; i < 120; i++) { sim.update(1 / 120, body); body.step(1 / 120, { x: 0, z: 0 }, c); }
  assert.ok(body.grounded && body.on === gear);
  const turned = Math.atan2(body.pos.z - gear.z, body.pos.x - gear.x);
  assert.ok(Math.abs(turned) > 0.5, `turned ${turned}`);
  const coin = c.coins.find((k) => k.ride === gear), x = coin.x;
  sim.update(0.5, body);
  assert.notEqual(coin.x, x);
});

test("a millstone's arm knocks her unless she jumps it", () => {
  const c = buildCourse(mill), sim = new CourseSim(c), sw = c.sweeps[0], body = new Body();
  sim.power();
  const [a] = sim.armsOf(sw), d = (MILLSTONE.r + sw.len) / 2;
  body.place(sw.x + Math.cos(a) * d, sw.y, sw.z + Math.sin(a) * d);
  assert.ok(sim.hazardAt(body));
  body.pos.y += 1;
  assert.equal(sim.hazardAt(body), null);
});
