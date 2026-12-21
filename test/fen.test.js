import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, floorBelow, overlaps } from '../src/physics.js';
import {
  ISLANDS, FEN_ARRIVE, FEN_COINS, POSTS, TIDE, DECK, STONE, WALK_W, walks, tideStones,
  groundAt, fenSolids, waterAt, stonesUp, keepInFen,
} from '../src/fenWorld.js';

const HIGH = TIDE.mid + TIDE.swing, LOW = TIDE.mid - TIDE.swing;
const world = { solids: fenSolids(), groundAt };

test('the tide rises and falls, and the stepping stones show only at low tide', () => {
  const levels = Array.from({ length: 400 }, (_, i) => waterAt(i * 0.1));
  assert.ok(Math.min(...levels) < LOW + 0.01 && Math.max(...levels) > HIGH - 0.01);
  assert.ok(stonesUp(LOW) && !stonesUp(HIGH));
  const upFor = levels.filter(stonesUp).length / levels.length;
  assert.ok(upFor > 0.3 && upFor < 0.6, `the stones are up ${Math.round(upFor * 100)}% of the time`);
});

test('every island stays dry at high tide, and Wren arrives on dry land', () => {
  for (const [k, s] of Object.entries(ISLANDS)) assert.ok(groundAt(s.x, s.z) > HIGH + 0.3, k);
  assert.ok(groundAt(FEN_ARRIVE.x, FEN_ARRIVE.z) > HIGH + 0.3);
});

test('each boardwalk starts and ends on an island, a small step up from it', () => {
  for (const w of walks) {
    for (const [x, z] of [w.a, w.b]) {
      if (walks.some((o) => o !== w && [o.a, o.b].some((e) => Math.hypot(e[0] - x, e[1] - z) < 1))) continue; // (a bend, where two meet)
      const g = groundAt(x, z);
      assert.ok(g > HIGH + 0.1 && DECK - g < 0.35 && DECK - g > -0.05, `end (${x}, ${z}): ground ${g.toFixed(2)}`);
    }
  }
});

test('the stepping stones can be jumped, from shore to shore', () => {
  const edge = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) - STONE.size;
  for (let i = 1; i < tideStones.length; i++) assert.ok(edge(tideStones[i - 1], tideStones[i]) < 1.4, `gap ${i}`);
  // The first and last stones touch dry land (at low tide).
  for (const s of [tideStones[0], tideStones.at(-1)]) {
    const dry = Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * Math.PI * 2; return groundAt(s.x + Math.cos(a) * 1.6, s.z + Math.sin(a) * 1.6); });
    assert.ok(Math.max(...dry) > LOW + 0.2, 'shore next to the end stones');
  }
});

test('every coin can be reached: over a boardwalk, a stone or dry ground, and not inside anything', () => {
  for (const c of FEN_COINS) {
    const under = floorBelow(world, c.x, c.z, c.y);
    assert.ok(under.y > (c.on === 'stone' ? LOW : HIGH) && c.y - under.y < 1.3, `${c.id} (${c.on}) floor ${under.y.toFixed(2)}`);
    for (const s of world.solids) if (s.kind === 'box' && s.look !== 'walk' && s.look !== 'tide' && s.look !== 'causeway') assert.ok(!overlaps(s, c.x, c.z, 0.2) || s.max[1] < c.y - 0.8, `${c.id} is inside something`);
  }
});

test('lantern posts never stand on a boardwalk', () => {
  for (const p of POSTS) {
    for (const s of world.solids.filter((s) => s.look === 'walk')) assert.ok(!overlaps(s, p.x, p.z, 0.3), `post at ${p.x}, ${p.z}`);
  }
});

test('the fen is walled in by reeds and fog: she slides along the edge', () => {
  const p = { x: 0, z: -50 }, v = { x: 3, z: -4 };
  assert.ok(keepInFen(p, v));
  assert.ok(Math.abs(Math.hypot(p.x, p.z) - 44) < 1e-6 && v.z === 0 && v.x === 3);
});

test('Wren can walk from the gate along the boardwalk to the village without getting her feet wet', () => {
  const body = new Body();
  body.place(FEN_ARRIVE.x, groundAt(FEN_ARRIVE.x, FEN_ARRIVE.z) + 0.05, FEN_ARRIVE.z);
  let lowest = Infinity;
  for (let i = 0; i < 120 * 6 && body.pos.z > 4; i++) {
    body.step(1 / 120, { x: 0, z: -1 }, world);
    lowest = Math.min(lowest, body.pos.y);
  }
  assert.ok(body.pos.z <= 4, `got to z ${body.pos.z.toFixed(1)}`);
  assert.ok(lowest > HIGH, `lowest ${lowest.toFixed(2)}`);
  assert.ok(Math.abs(body.pos.x) < WALK_W / 2);
});

test('the Meadow and the Fen are one world: the causeway runs smoothly over the Fen wall', async () => {
  const { groundHeight, GATE, LANE } = await import('../src/meadow.js');
  const { SEAM, FEN_O, SEAM_LOCAL } = await import('../src/fenWorld.js');
  // The ground never jumps more than a step on the walk north from the gate into the Fen.
  let last = groundHeight(GATE.x, GATE.z + 2);
  for (let z = GATE.z + 2; z > SEAM - 12; z -= 0.25) {
    const y = groundHeight(GATE.x, z);
    assert.ok(Math.abs(y - last) < 0.2, `a jump in the ground at z ${z.toFixed(2)}`);
    last = y;
  }
  // The Fen's broken south wall leaves a gap at least as wide as the causeway.
  const lane = { x: GATE.x - FEN_O.x, z: SEAM_LOCAL + 0.5 };
  for (const dx of [-LANE.half, 0, LANE.half]) {
    assert.ok(!fenSolids().some((s) => overlaps(s, lane.x + dx, lane.z, 0.32)), `the wall blocks the causeway at x ${dx}`);
  }
  assert.equal(SEAM, FEN_O.z + SEAM_LOCAL);
});

test('the path west runs dry above the high tide, between low walls, to the West Gate', async () => {
  const { groundHeight, GATE, LANE, WEST_GATE, WEST_PATH_Z, keepOnDyke } = await import('../src/meadow.js');
  // Dry all the way, even at high tide, and no steps too big.
  let last = groundHeight(GATE.x, WEST_PATH_Z);
  for (let x = GATE.x; x > WEST_GATE.x + 1; x -= 0.25) {
    const y = groundHeight(x, WEST_PATH_Z);
    assert.ok(y > HIGH + 0.1, `under water at x ${x}`);
    assert.ok(Math.abs(y - last) < 0.2, `a jump in the path at x ${x}`);
    last = y;
  }
  // Off the path, it's deep water.
  assert.ok(groundHeight(-15, WEST_PATH_Z - 6) < LOW - 1);
  // She can't step off it, and slides along its walls.
  const p = { x: -12, z: WEST_PATH_Z - 3 }, v = { x: -1, z: -2 };
  assert.ok(keepOnDyke(p, v));
  assert.ok(Math.abs(p.z - (WEST_PATH_Z - LANE.half)) < 1e-6 && v.z === 0 && v.x === -1);
  // Where the paths cross, she can turn either way.
  assert.equal(keepOnDyke({ x: GATE.x - 1, z: WEST_PATH_Z }, { x: 0, z: 0 }), null);
  assert.equal(keepOnDyke({ x: GATE.x, z: WEST_PATH_Z - 5 }, { x: 0, z: 0 }), null);
});
