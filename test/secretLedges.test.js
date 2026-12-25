// The secret embers up stairs of little ledges (the Whispering Wood, the Vine Swing, the Canopy
// Walk, the Hoodoo Hop, the Cliff Dwellings): each ledge takes the Boots' double jump (one jump is
// not enough), and the ember is on the top one. Real physics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/course.js';
import { Body, MOVE, toWorld, toLocal } from '../src/physics.js';

const DT = 1 / 120;
const LEVELS = ['whisperingWood', 'vineSwing', 'canopyWalk', 'hoodooHop', 'cliffDwellings', 'windyRidge', 'rockslide'];

/** From the path (i = 0) or ledge i - 1, runs at ledge i and jumps. Lands on it? */
function leap(c, ledges, i, double) {
  MOVE.airJumps = double ? 1 : 0;
  const f = { x: ledges[0].o[0], z: ledges[0].o[1], yaw: ledges[0].yaw };
  const from = ledges[i - 1], to = ledges[i], tx = (to.min[0] + to.max[0]) / 2, side = Math.sign(tx);
  const b = new Body();
  // (from the path: beside the ledge, at the path's edge, running out sideways; or along the way, if it hangs over it)
  let sx, sz, dir, y;
  if (from) { [sx, sz] = toWorld(f, tx, from.max[2] - 0.4); dir = [0, -1]; y = from.max[1]; }
  else if (side) { [sx, sz] = toWorld(f, side * (c.width / 2 - 0.6), (to.min[2] + to.max[2]) / 2); dir = [side, 0]; }
  else { [sx, sz] = toWorld(f, 0, to.max[2] + 4); dir = [0, -1]; }
  if (y === undefined) y = c.spine.reduce((a, s) => (Math.hypot(s.x - sx, s.z - sz) < Math.hypot(a.x - sx, a.z - sz) ? s : a)).y;
  b.place(sx, y + 0.05, sz);
  for (let t = 0; t < 0.3; t += DT) b.step(DT, { x: 0, z: 0 }, c);
  const [wx, wz] = toWorld({ x: 0, z: 0, yaw: f.yaw }, dir[0], dir[1]);
  let jumps = 0;
  for (let t = 0; t < 4; t += DT) {
    const [lx, lz] = toLocal(f, b.pos.x, b.pos.z);
    // (jump at the edge: the end of the ledge she's on, the edge of the path, or just before the next)
    const ready = from ? lz < from.min[2] + 0.5 : side ? side * lx > c.width / 2 - 0.35 : lz < to.max[2] + 1.6;
    if (jumps === 0 && b.grounded && ready) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    const over = lx > to.min[0] + 0.5 && lx < to.max[0] - 0.5 && lz < to.max[2] - 0.6 && lz > to.min[2] + 0.4; // (over it: stop)
    b.step(DT, over && jumps ? { x: 0, z: 0 } : { x: wx, z: wz }, c);
    if (jumps && b.grounded && t > 0.4) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - to.max[1]) < 0.12;
}

test('mistyAscent: on from its hidden ledge behind the water, three more, each needing a double jump, the ember on the top one', async () => {
  const level = (await import('../src/levels/mistyAscent.js')).default, c = buildCourse(level);
  const ledges = c.solids.filter((s) => s.look === 'ledge').sort((p, q) => p.max[1] - q.max[1]);
  assert.equal(ledges.length, 4);
  for (let i = 1; i < 4; i++) {
    assert.ok(!leap(c, ledges, i, false), `ledge ${i + 1} can be reached with one jump`);
    assert.ok(leap(c, ledges, i, true), `ledge ${i + 1} cannot be reached with a double jump`);
  }
  const top = ledges.at(-1), f = { x: top.o[0], z: top.o[1], yaw: top.yaw }, [lx, lz] = toLocal(f, c.secret.x, c.secret.z);
  assert.ok(Math.abs(lx) < 1.4 && lz < top.max[2] && lz > top.min[2] && Math.abs(c.secret.y - 1 - top.max[1]) < 0.01, 'the ember is not on the top ledge');
});

for (const name of LEVELS) {
  test(`${name}: the secret is up four ledges, each needing a double jump, the ember on the top one`, async () => {
    const level = (await import(`../src/levels/${name}.js`)).default, c = buildCourse(level);
    const ledges = c.solids.filter((s) => s.look === 'ledge').sort((p, q) => p.max[1] - q.max[1]);
    assert.equal(ledges.length, 4);
    for (let i = 0; i < ledges.length; i++) {
      // (the Cliff Dwellings' path rises a little beside its first ledge: that one step takes one jump, as it always has)
      if (!(name === 'cliffDwellings' && i === 0)) assert.ok(!leap(c, ledges, i, false), `ledge ${i + 1} can be reached with one jump`);
      assert.ok(leap(c, ledges, i, true), `ledge ${i + 1} cannot be reached with a double jump`);
    }
    const top = ledges.at(-1), f = { x: top.o[0], z: top.o[1], yaw: top.yaw }, [lx, lz] = toLocal(f, c.secret.x, c.secret.z);
    assert.ok(lx > top.min[0] && lx < top.max[0] && lz < top.max[2] && lz > top.min[2] && Math.abs(c.secret.y - 1 - top.max[1]) < 0.01, 'the ember is not on the top ledge');
  });
}
