// The spiral stairs (src/stair.js) that hold the open games' secret embers: each ledge a double jump
// up from the one before (one jump never gets there), the first from the floor, the ember on the top.
// Real physics, in each game's own world.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { STAIR } from '../src/stair.js';

const DT = 1 / 120;
const centre = (s) => [(s.min[0] + s.max[0]) / 2, (s.min[2] + s.max[2]) / 2];

/** From the floor (i = 0) or ledge i - 1, at ledge i: a jump (and another, if `double`). Lands on it? */
export function leap(world, st, i, double, near = 0.9) {
  MOVE.airJumps = double ? 1 : 0;
  const to = st.ledges[i], from = st.ledges[i - 1], [tx, tz] = centre(to), b = new Body();
  let sx, sz, sy;
  if (from) { [sx, sz] = centre(from); sy = from.max[1]; }
  else { const ox = tx - st.x, oz = tz - st.z, l = Math.hypot(ox, oz); sx = tx + (ox / l) * (st.size / 2 + 2.2); sz = tz + (oz / l) * (st.size / 2 + 2.2); sy = Math.max(world.groundAt?.(sx, sz) ?? -Infinity, st.y); }
  b.place(sx, sy + 0.05, sz);
  for (let t = 0; t < 0.2; t += DT) b.step(DT, { x: 0, z: 0 }, world);
  let jumps = 0;
  for (let t = 0; t < 3; t += DT) {
    const dx = tx - b.pos.x, dz = tz - b.pos.z, d = Math.hypot(dx, dz);
    if (jumps === 0 && b.grounded && (from || d < st.size / 2 + near)) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    b.step(DT, d < 0.4 ? { x: 0, z: 0 } : { x: dx / d, z: dz / d }, world);
    if (jumps && b.grounded && t > 0.3) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - to.max[1]) < 0.12;
}

/** The checks, for one game's stair. */
export function checkStair(name, world, st, secret) {
  test(`${name}: the secret is up a spiral stair of four ledges, each a double jump, the ember on the top`, () => {
    assert.equal(st.ledges.length, 4);
    for (let i = 0; i < 4; i++) {
      // (from the floor she picks where to jump from: try a few)
      const tries = i ? [0.9] : [0.3, 0.6, 0.9, 1.2, 1.5];
      assert.ok(!tries.some((n) => leap(world, st, i, false, n)), `ledge ${i + 1} can be reached with one jump`);
      assert.ok(tries.some((n) => leap(world, st, i, true, n)), `ledge ${i + 1} cannot be reached with a double jump`);
    }
    const top = st.ledges.at(-1), [x, z] = centre(top);
    assert.ok(Math.hypot(secret.x - x, secret.z - z) < 0.01 && Math.abs(secret.y - 1 - top.max[1]) < 0.01, 'the ember is not on the top ledge');
  });
}

const { StormSim, STAIR: stormStair, SECRET: stormSecret } = await import('../src/stormWorld.js');
checkStair('the Dust Storm', new StormSim().world, stormStair, stormSecret);
const { WispSim, STAIR: wispStair, SECRET: wispSecret } = await import('../src/wispWorld.js');
checkStair('the Wisp Chase', new WispSim().world, wispStair, wispSecret);
const { MazeSim, STAIR: mazeStair, SECRET: mazeSecret } = await import('../src/mazeWorld.js');
checkStair('the Thorn Maze', new MazeSim().world, mazeStair, mazeSecret);
const { EchoSim, STAIR: echoStair, SECRET: echoSecret } = await import('../src/echoWorld.js');
checkStair('the Echoing Stones', new EchoSim().world, echoStair, echoSecret);
const { buildTemple, TempleSim } = await import('../src/templeWorld.js');
const temple = buildTemple();
const { BellSim, STAIR: bellStair, SECRET: bellSecret } = await import('../src/bellWorld.js');
checkStair('the Sunken Bell Tower', new BellSim().world, bellStair, bellSecret);
checkStair('the Lost Temple', new TempleSim(temple).world, temple.stair, temple.secret);
