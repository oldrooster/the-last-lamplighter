// The Vine Swing's secret ember: up a stair of ledges hung high over the path. Each one takes the
// Boots' double jump (one jump is not enough), and the ember is on the top one. Real physics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/course.js';
import { Body, MOVE, toWorld, toLocal } from '../src/physics.js';
import level from '../src/levels/vineSwing.js';

const DT = 1 / 120;
const c = buildCourse(level);
const ledges = c.solids.filter((s) => s.look === 'ledge');
const f = { x: ledges[0].o[0], z: ledges[0].o[1], yaw: ledges[0].yaw }; // (the frame they hang in)

/** From the deck (i = 0) or ledge i - 1, runs along the path at ledge i and jumps. Lands on it? */
function leap(i, double) {
  MOVE.airJumps = double ? 1 : 0;
  const b = new Body(), from = ledges[i - 1], to = ledges[i];
  const startZ = from ? from.max[2] - 0.4 : to.max[2] + 4, [sx, sz] = toWorld(f, 0, startZ);
  b.place(sx, (from ? from.max[1] : c.spine.find((s) => Math.hypot(s.x - sx, s.z - sz) < 2).y) + 0.05, sz);
  for (let t = 0; t < 0.3; t += DT) b.step(DT, { x: 0, z: 0 }, c);
  const edge = from ? from.min[2] : to.max[2]; // (jump from the end of this ledge, or just before the next)
  const [fx, fz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, 0, -1);
  let jumps = 0;
  for (let t = 0; t < 4; t += DT) {
    const lz = toLocal(f, b.pos.x, b.pos.z)[1];
    if (jumps === 0 && b.grounded && lz < edge + (from ? 0.5 : 1.6)) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    const onTo = lz < to.max[2] - 0.6; // (over the ledge: stop running, so she doesn't run off the far end)
    b.step(DT, onTo && jumps ? { x: 0, z: 0 } : { x: fx, z: fz }, c);
    if (jumps && b.grounded && t > 0.4) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - to.max[1]) < 0.12;
}

test('the Vine Swing’s secret is up a stair of three ledges, each needing a double jump', () => {
  assert.equal(ledges.length, 3);
  for (let i = 0; i < ledges.length; i++) {
    assert.ok(!leap(i, false), `ledge ${i + 1} can be reached with one jump`);
    assert.ok(leap(i, true), `ledge ${i + 1} cannot be reached with a double jump`);
  }
  const top = ledges.at(-1), [lx, lz] = toLocal(f, c.secret.x, c.secret.z);
  assert.ok(Math.abs(lx) < 1 && lz < top.max[2] && lz > top.min[2] && Math.abs(c.secret.y - 1 - top.max[1]) < 0.01, 'the ember is not on the top ledge');
});
