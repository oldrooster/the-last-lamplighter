// A simple bot runs the whole Whispering Wood with the real physics, to prove it
// can be finished (hazards aside), and to see how long a good run takes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, CourseSim } from '../src/course.js';
import { Body, floorBelow, topOf, MOVE } from '../src/physics.js';
import wood from '../src/levels/whisperingWood.js';

const DT = 1 / 120;

/** The x of whatever there is to stand on near `z`, so the bot steers onto stepping stones. */
function laneAt(course, z, y) {
  let best = null;
  for (const s of course.solids) {
    if (s.off || s.look === 'pillar' || s.kind !== 'box') continue;
    if (s.min[2] - 0.2 <= z && s.max[2] + 0.2 >= z && topOf(s) <= y + 2.2) {
      if (!best || topOf(s) > topOf(best)) best = s;
    }
  }
  return best ? (best.min[0] + best.max[0]) / 2 : null;
}

export function botRun(level, limit = 300) {
  const course = buildCourse(level), sim = new CourseSim(course), body = new Body();
  const start = course.checkpoints[0];
  body.place(start.x, start.y, start.z);
  let t = 0, waiting = 0, hold = 0, target = null;
  while (t < limit) {
    sim.update(DT, body);
    const p = body.pos;
    if (p.y < course.killY) return { finished: false, fell: true, z: p.z, t };
    if (p.z < course.finish.z + 3) return { finished: true, t };

    // Steer towards the next thing to stand on.
    const lane = laneAt(course, p.z - 2.2, p.y) ?? laneAt(course, p.z - 0.8, p.y) ?? p.x;
    const wish = { x: Math.max(-1, Math.min(1, ((target?.x ?? lane) - p.x) * 2)), z: -1 };

    if (body.grounded) {
      target = null;
      const ahead = floorBelow(course, lane, p.z - 0.3, p.y + MOVE.step, 0.2);
      const edge = !(ahead.y > p.y - 1);
      const wall = floorBelow(course, lane, p.z - 0.6, p.y + 2, 0.2).y > p.y + MOVE.step;
      // What is there to land on further on?
      let land = null;
      for (let d = 0.8; d <= 4.2 && edge; d += 0.1) {
        const f = floorBelow(course, laneAt(course, p.z - d, p.y) ?? lane, p.z - d, p.y + 1.9, 0.2);
        if (f.y > p.y - 1.2 && f.on) { land = f.on; break; }
      }
      if (land) {
        // Aim for the middle of it: a short hop for something close, a long jump for far.
        const cz = Math.max(land.min[2] + 0.6, Math.min(land.max[2] - 0.6, p.z - 2.4)), d = p.z - cz;
        target = { x: (land.min[0] + land.max[0]) / 2, z: cz };
        hold = d < 1.2 ? 0.1 : 0.5;
        body.pressJump();
        waiting = 0;
      } else if (wall) {
        hold = 0.5;
        body.pressJump();
      } else if (edge) {
        wish.z = 0; // wait for a platform to come
        waiting += DT;
        if (waiting > 15) return { finished: false, stuck: true, z: p.z, t };
      }
    } else {
      hold -= DT;
      if (hold <= 0) body.releaseJump();
      // Steer in the air: ease off if about to overshoot.
      if (target) wish.z = Math.max(-1, Math.min(1, (target.z - p.z) * 1.5));
    }
    body.step(DT, wish, course);
    t += DT;
  }
  return { finished: false, timeout: true, z: body.pos.z, t };
}

test('a simple bot can run the whole Whispering Wood', () => {
  const r = botRun(wood);
  assert.ok(r.finished, `bot stopped: ${JSON.stringify(r)}`);
  assert.ok(r.t < wood.parTime, `bot took ${r.t.toFixed(1)} s, target is ${wood.parTime} s`);
  console.log(`  bot finished in ${r.t.toFixed(1)} s (target ${wood.parTime} s)`);
});
