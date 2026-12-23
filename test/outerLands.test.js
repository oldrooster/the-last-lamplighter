// On from the Badlands: the Echoing Canyon, and on from that, the Gloomwood. Each through a gate on
// the edge of the land before, then along a path cut through the rock. With the real physics: shut,
// each gate stops her; open, she can walk all the way from one land into the next.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body } from '../src/physics.js';

globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
globalThis.window ??= { innerWidth: 1000 };
const { groundHeight } = await import('../src/meadow.js');
const { LINKS, along, BAD_O, BAD_R, CANYON_O, CANYON_R, FOREST_O, FOREST_R } = await import('../src/outlands.js');
const { buildBadlands } = await import('../src/badlands.js');
const { buildCanyon } = await import('../src/canyon.js');
const { buildForest } = await import('../src/forest.js');
const { keepInBadlands, ARRIVE: BAD_ARRIVE } = await import('../src/badlandsWorld.js');
const { keepInCanyon, ARRIVE: CANYON_ARRIVE, CANYON_COINS, STREAM, WATER, canyonLocal } = await import('../src/canyonWorld.js');
const { keepInForest, ARRIVE: FOREST_ARRIVE, FOREST_COINS, GLOVE, forestLocal } = await import('../src/forestWorld.js');
const { CANYON_EMBERS, FOREST_EMBERS, BAD_EMBERS } = await import('../src/rules.js');

const bad = buildBadlands(), canyon = buildCanyon(), forest = buildForest();
const world = { solids: [...bad.world.solids, ...canyon.world.solids, ...forest.world.solids], groundAt: groundHeight };
const DT = 1 / 60;

/** Walks along `pts` (world), keeping in whichever land she is nearest. Says where she got to. */
function walk(pts, keep, seconds = 40) {
  const b = new Body(), [sx, sz] = pts[0];
  b.place(sx, groundHeight(sx, sz) + 0.05, sz);
  let i = 1;
  for (let t = 0; t < seconds && i < pts.length; t += DT) {
    const [px, pz] = pts[i], dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.6) { i++; continue; }
    b.step(DT, { x: dx / d, z: dz / d }, world);
    keep(b);
  }
  return { b, reached: i >= pts.length };
}
const W = (O, p) => [p.x + O.x, p.z + O.z];
const keepAll = (open) => (b) => {
  const near = [[BAD_O, BAD_R, (p, v) => keepInBadlands(p, v, open ? [LINKS.canyon] : [])], [CANYON_O, CANYON_R, (p, v) => keepInCanyon(p, v, open ? [LINKS.forest] : [])], [FOREST_O, FOREST_R, keepInForest]]
    .sort((a, c) => Math.hypot(b.pos.x - a[0].x, b.pos.z - a[0].z) - a[1] - (Math.hypot(b.pos.x - c[0].x, b.pos.z - c[0].z) - c[1]))[0];
  near[2](b.pos, b.vel);
};

test('each way on is a path she can walk: no step too steep, the ground cut level to it', () => {
  for (const L of Object.values(LINKS)) {
    let last = null;
    for (let s = 0; s <= L.length; s += 0.5) {
      const [x, z] = along(L.pts, s), y = groundHeight(x, z);
      assert.ok(Math.abs(y - L.top(s / L.length)) < 0.35, `${L.id} path ${s.toFixed(1)} m along is ${y.toFixed(2)}, not ${L.top(s / L.length).toFixed(2)}`);
      if (last !== null) assert.ok(Math.abs(y - last) / 0.5 < 0.62, `${L.id} path too steep ${s} m along`);
      last = y;
    }
  }
});

test('the gates need more embers each time', () => {
  assert.ok(BAD_EMBERS < CANYON_EMBERS && CANYON_EMBERS < FOREST_EMBERS);
});

test('shut, the gate on the Badlands’ edge stops her; open, she walks down into the canyon and up into the Gloomwood', () => {
  const route = [W(BAD_O, BAD_ARRIVE), ...LINKS.canyon.pts, W(CANYON_O, CANYON_ARRIVE), ...LINKS.forest.pts, W(FOREST_O, FOREST_ARRIVE)];
  // (from the middle of the Badlands, out along the way on)
  const shut = walk(route, keepAll(false), 25);
  assert.ok(Math.hypot(shut.b.pos.x - BAD_O.x, shut.b.pos.z - BAD_O.z) < BAD_R + 0.5, 'she got past the shut gate');
  bad.gates.canyon.unlock(true);
  canyon.gates.forest.unlock(true);
  const open = walk(route, keepAll(true), 90);
  assert.ok(open.reached, `she stopped at ${open.b.pos.x.toFixed(1)}, ${open.b.pos.z.toFixed(1)}`);
});

test('the canyon’s stream is water over a bed she can wade, and its coins and the Gloomwood’s are all above ground', () => {
  for (let k = 1; k < STREAM.length - 1; k++) {
    const [x, z] = STREAM[k];
    if (Math.hypot(x, z) > CANYON_R - 2) continue;
    const bed = canyonLocal(x, z);
    assert.ok(bed < WATER - 0.2 && bed > WATER - 1.2, `the stream at ${x}, ${z} is ${(WATER - bed).toFixed(2)} deep`);
  }
  for (const c of CANYON_COINS) assert.ok(c.y > Math.max(canyonLocal(c.x, c.z), WATER) + 0.5, `canyon coin ${c.id}`);
  for (const c of FOREST_COINS) assert.ok(c.y > forestLocal(c.x, c.z) + 0.5, `forest coin ${c.id}`);
});

test('Hazel’s glove lies at the back of the Gloomwood, out of sight of the way in', () => {
  const d = Math.hypot(GLOVE.x - FOREST_ARRIVE.x, GLOVE.z - FOREST_ARRIVE.z);
  assert.ok(d > 40, `only ${d.toFixed(1)} m from the way in`);
  assert.ok(Math.hypot(GLOVE.x, GLOVE.z) < FOREST_R - 2);
});
