// Every lantern checkpoint in every path game leaves Wren standing safely on solid ground when
// she respawns there: not over a gap, and not where a monster gets her before she can move.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim } from '../src/course.js';
import { Body } from '../src/physics.js';
import whisperingWood from '../src/levels/whisperingWood.js';
import oldMill from '../src/levels/oldMill.js';
import vineSwing from '../src/levels/vineSwing.js';
import canopyWalk from '../src/levels/canopyWalk.js';

const DT = 1 / 120;

for (const level of [whisperingWood, oldMill, vineSwing, canopyWalk]) {
  test(`every lantern in ${level.name} is safe to respawn at`, () => {
    const course = buildCourse(level);
    course.checkpoints.forEach((cp, i) => {
      const body = new Body(), sim = new CourseSim(course);
      body.place(cp.x, cp.y + 0.05, cp.z);
      let hurt = false;
      for (let t = 0; t < 2; t += DT) {
        sim.update(DT, body);
        body.step(DT, { x: 0, z: 0 }, course);
        if (sim.hazardAt(body)) hurt = true;
      }
      assert.ok(body.grounded && body.pos.y > cp.y - 0.3, `lantern ${i} (at ${cp.dist.toFixed(1)} m): she falls`);
      assert.ok(!hurt, `lantern ${i} (at ${cp.dist.toFixed(1)} m): she is hurt standing there`);
    });
  });
}
