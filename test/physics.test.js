import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE, jumpHeight, floorBelow, toLocal } from '../src/physics.js';

const flat = (solids = []) => ({ solids, groundAt: () => 0 });
const still = { x: 0, z: 0 };
const run = (body, world, seconds, wish = still, dt = 1 / 60) => {
  for (let t = 0; t < seconds; t += dt) body.step(dt, wish, world);
};
const box = (x0, x1, top, z0, z1) => ({ kind: 'box', min: [x0, top - 3, z0], max: [x1, top, z1] });

test('holding jump longer jumps higher', () => {
  const tap = jumpHeight(0), half = jumpHeight(0.15), held = jumpHeight(5);
  assert.ok(tap > 0.3 && tap < 0.8, `a tap rises ${tap}`);
  assert.ok(half > tap && half < held, `half ${half}`);
  assert.ok(held > 2 && held < 2.4, `a held jump rises ${held}`);
});

test('she stands on the ground and lands after a jump', () => {
  const b = new Body(0, 0, 0), w = flat();
  run(b, w, 0.1);
  assert.ok(b.grounded);
  b.pressJump();
  b.step(1 / 60, still, w);
  assert.ok(!b.grounded && b.vel.y > 0);
  b.releaseJump();
  let landed = false;
  for (let i = 0; i < 120 && !landed; i++) landed = !!b.step(1 / 60, still, w).landed;
  assert.ok(landed && b.grounded && b.pos.y === 0);
});

test('a jump pressed just before landing still happens', () => {
  const b = new Body(0, 0.3, 0), w = flat();
  b.pressJump();
  let jumped = false;
  for (let i = 0; i < 30 && !jumped; i++) jumped = !!b.step(1 / 60, still, w).jumped;
  assert.ok(jumped);
});

test('a jump just after running off an edge still works', () => {
  const b = new Body(0, 2, -0.5), w = { solids: [box(-2, 2, 2, -1, 0)] };
  run(b, w, 0.1);
  assert.ok(b.grounded);
  for (let i = 0; i < 60 && b.grounded; i++) b.step(1 / 60, { x: 0, z: 1 }, w);
  assert.ok(!b.grounded, 'ran off the edge');
  b.pressJump();
  assert.ok(b.step(1 / 60, { x: 0, z: 1 }, w).jumped);
});

test('walls stop her, low steps do not', () => {
  const wall = flat([box(-5, 5, 2, -3, -2)]), b = new Body(0, 0, 0);
  run(b, wall, 2, { x: 0, z: -1 });
  assert.ok(b.pos.z > -2 && b.pos.z < -1.5, `stopped at ${b.pos.z}`);
  const step = flat([box(-5, 5, 0.3, -3, -2)]), c = new Body(0, 0, 0);
  run(c, step, 0.6, { x: 0, z: -1 });
  assert.ok(c.pos.y === 0.3 || c.pos.z < -3, 'walked up the step');
});

test('a held running jump clears a 3 m gap and lands on a 1.3 m ledge', () => {
  const w = { solids: [box(-2, 2, 0, -10, 0), box(-2, 2, 0, -30, -13)] }, b = new Body(0, 0, -1);
  run(b, w, 1, { x: 0, z: -1 });
  while (b.pos.z > -9.6) b.step(1 / 60, { x: 0, z: -1 }, w);
  b.pressJump();
  run(b, w, 1.2, { x: 0, z: -1 });
  assert.ok(b.grounded && b.pos.y === 0, `landed at y ${b.pos.y} z ${b.pos.z}`);

  const up = flat([box(-2, 2, 1.3, -20, -3)]), c = new Body(0, 0, 0);
  run(c, up, 0.2, { x: 0, z: -1 });
  c.pressJump();
  run(c, up, 1, { x: 0, z: -1 });
  assert.equal(c.pos.y, 1.3);
});

test('she rides a moving platform', () => {
  const plat = { ...box(-1, 1, 1, -1, 1), delta: [0.1, 0, 0] }, w = { solids: [plat] }, b = new Body(0, 1, 0);
  b.step(1 / 60, still, w);
  assert.ok(b.grounded && b.on === plat);
  const x = b.pos.x;
  b.step(1 / 60, still, w);
  assert.ok(Math.abs(b.pos.x - x - 0.1) < 1e-9);
});

test('she bumps her head on a ceiling', () => {
  const w = flat([box(-2, 2, 5, -2, 2)]);
  w.solids[0].min[1] = 2.5;
  const b = new Body(0, 0, 0);
  run(b, w, 0.1);
  b.pressJump();
  run(b, w, 0.5);
  assert.ok(b.pos.y + MOVE.height <= 2.5 + 1e-9);
});

test('off solids are ignored', () => {
  const s = box(-1, 1, 1, -1, 1);
  assert.equal(floorBelow({ solids: [s] }, 0, 0, 2).y, 1);
  s.off = true;
  assert.equal(floorBelow({ solids: [s] }, 0, 0, 2).y, -Infinity);
});

test('turned boxes stop her and hold her up', () => {
  // A wall 1 m thick, turned 45 degrees.
  const wall = { kind: 'box', min: [-50, -3, -0.5], max: [50, 3, 0.5], o: [0, -4], yaw: Math.PI / 4 };
  const w = flat([wall]), b = new Body(0, 0, 0);
  run(b, w, 2, { x: 0, z: -1 });
  // She slides along it, but never gets through it.
  const [, lz] = toLocal({ x: 0, z: -4, yaw: Math.PI / 4 }, b.pos.x, b.pos.z);
  assert.ok(lz > 0.5 + MOVE.radius - 0.01, `in the wall at ${lz}`);
  const floor = { ...wall, min: [-5, -3, -5], max: [5, 1, 5] };
  const c = new Body(2, 1.2, -4);
  run(c, { solids: [floor] }, 0.5);
  assert.ok(c.grounded && Math.abs(c.pos.y - 1) < 1e-9);
});
