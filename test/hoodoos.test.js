// The Hoodoo Hop: across the tops of the hoodoos, seen from behind. Hoodoo tops that step up,
// crumbling caps, tumbleweeds, gusts, and a secret on leaning hoodoos the Boots reach. Real physics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/course.js';
import { Body, MOVE, toWorld, toLocal, turn } from '../src/physics.js';
import level from '../src/levels/hoodooHop.js';

const DT = 1 / 120;
const c = buildCourse(level);
const frame = (s) => ({ x: s.o[0], z: s.o[1], yaw: s.yaw });

test('the hop has every kind of hazard, and fair gaps and steps', () => {
  assert.ok(c.logs.length >= 3, 'tumbleweeds');
  assert.ok(c.sprays.length >= 3, 'gusts');
  assert.ok(c.solids.filter((s) => s.crumble).length >= 10, 'crumbling caps');
  assert.ok(c.checkpoints.length >= 6);
  for (const p of level.pieces) {
    if ('gap' in p && !('stones' in p)) assert.ok(p.gap <= 2.6 && (p.rise ?? 0) <= 1.2, JSON.stringify(p));
    if ('stones' in p) assert.ok((p.gap ?? 1.2) <= 1.8 && (p.rise ?? 0) <= 1.0, JSON.stringify(p));
  }
  // The hoodoo tops do step up: the end is well above the start.
  assert.ok(c.finish.y > 3, `the finish is only ${c.finish.y} m up`);
});

/** Runs from `back` m before the front of ledge `to` (along its frame) and jumps (twice, if `double`), from height y. Lands on it? */
function reach(to, y, back, double) {
  MOVE.airJumps = double ? 1 : 0;
  const f = frame(to), [fx, fz] = turn(f.yaw, 0, -1), b = new Body(), [sx, sz] = toWorld(f, 0, to.max[2] + back);
  b.place(sx, y + 0.05, sz);
  for (let t = 0; t < 0.2; t += DT) b.step(DT, { x: 0, z: 0 }, c);
  let jumps = 0;
  for (let t = 0; t < 3; t += DT) {
    const lz = toLocal(f, b.pos.x, b.pos.z)[1];
    if (jumps === 0 && b.grounded && lz < to.max[2] + back - 1.2) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    b.step(DT, lz < (to.min[2] + to.max[2]) / 2 && jumps ? { x: 0, z: 0 } : { x: fx, z: fz }, c);
    if (jumps && b.grounded && t > 0.3) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - to.max[1]) < 0.12;
}

test('the secret ember is up on the leaning hoodoos over the way: one jump never gets there, two do', () => {
  const ledges = c.solids.filter((s) => s.look === 'ledge').sort((p, q) => p.max[1] - q.max[1]);
  assert.equal(ledges.length, 2);
  const path = ledges[0].max[1] - level.pieces.find((p) => p.secret).secret.ledge[0];
  assert.equal(reach(ledges[0], path, 3.2, false), false, 'one jump reaches the first');
  assert.equal(reach(ledges[0], path, 3.2, true), true, 'two jumps don’t reach the first');
  assert.equal(reach(ledges[1], ledges[0].max[1], 4, false), false, 'one jump reaches the second');
  assert.equal(reach(ledges[1], ledges[0].max[1], 4, true), true, 'two jumps don’t reach the second');
  assert.ok(Math.abs(c.secret.y - 1 - ledges[1].max[1]) < 0.01, 'the ember is on the top one');
});
