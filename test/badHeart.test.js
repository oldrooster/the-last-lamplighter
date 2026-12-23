// The Badlands' hidden heart: up three ledges of the cliff behind the tallest hoodoo (each a
// double jump; one jump is not enough), and in a hollow at the top. Real physics, in the real
// Badlands. It's out of sight of where she comes in, behind the mesa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { maxHearts, freshSave } from '../src/rules.js';

globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
globalThis.window ??= { innerWidth: 1000 };
const { buildBadlands } = await import('../src/badlands.js');
const { BAD_O, ARRIVE, MESA, keepInBadlands } = await import('../src/badlandsWorld.js');
const bad = buildBadlands();
const { plan } = bad.climb;
const DT = 1 / 120;
const W = (x, z) => [x + BAD_O.x, z + BAD_O.z];

const on = (f, lx, lz) => { const c = Math.cos(f.yaw), s = Math.sin(f.yaw); return W(f.x + lx * c + lz * s, f.z - lx * s + lz * c); };
const stand = (i) => (i < 0 ? on(plan.ledges[0], -2.2, 3.4) : on(plan.ledges[i], 0, 1.9));

function leap(i, double) {
  MOVE.airJumps = double ? 1 : 0;
  const b = new Body(), [sx, sz] = stand(i - 1), [tx, tz] = stand(i), top = plan.ledges[i].top;
  b.place(sx, i ? plan.ledges[i - 1].top + 0.05 : bad.world.groundAt(sx, sz) + 0.05, sz);
  for (let t = 0; t < 0.3; t += DT) b.step(DT, { x: 0, z: 0 }, bad.world);
  let jumps = 0;
  for (let t = 0; t < 4; t += DT) {
    const dx = tx - b.pos.x, dz = tz - b.pos.z, d = Math.hypot(dx, dz);
    if (jumps === 0 && b.grounded && d < 2.2) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    b.step(DT, d > 0.25 ? { x: dx / d, z: dz / d } : { x: 0, z: 0 }, bad.world);
    keepInBadlands(b.pos, b.vel);
    if (jumps && b.grounded && t > 0.5) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - top) < 0.12;
}

test('every ledge up to the Badlands’ heart takes a double jump: one jump is not enough', () => {
  assert.equal(plan.ledges.length, 3);
  for (let i = 0; i < plan.ledges.length; i++) {
    assert.ok(!leap(i, false), `ledge ${i + 1} can be reached with one jump`);
    assert.ok(leap(i, true), `ledge ${i + 1} cannot be reached with a double jump`);
  }
});

test('from the top ledge she can walk into the hollow, right up to the heart', () => {
  const b = new Body(), [sx, sz] = stand(plan.ledges.length - 1), c = plan.cave;
  b.place(sx, plan.ledges.at(-1).top + 0.05, sz);
  const way = [on(c, 0, c.deep + 2), W(plan.heart.x, plan.heart.z)];
  let i = 0;
  for (let t = 0; t < 8 && i < way.length; t += DT) {
    const [px, pz] = way[i], dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.4) { i++; continue; }
    b.step(DT, { x: dx / d, z: dz / d }, bad.world);
    keepInBadlands(b.pos, b.vel);
  }
  const [hx, hz] = W(plan.heart.x, plan.heart.z);
  assert.ok(Math.hypot(b.pos.x - hx, b.pos.z - hz) < 1.3, 'she can’t get to the heart');
  assert.ok(Math.abs(b.pos.y + 0.7 - plan.heart.y) < 1.4);
});

test('it is hidden: on the far side of the mesa from where she comes in, and gives one more heart', () => {
  const ang = (x, z) => Math.atan2(z - MESA.z, x - MESA.x);
  const diff = Math.abs(((ang(plan.heart.x, plan.heart.z) - ang(ARRIVE.x, ARRIVE.z)) * 180 / Math.PI + 540) % 360 - 180);
  assert.ok(diff > 120, `only ${diff.toFixed(0)}° round the mesa from the way in`);
  assert.equal(maxHearts({ heart: true, badHeart: true }), 6);
  assert.equal(freshSave().badHeart, false);
});
