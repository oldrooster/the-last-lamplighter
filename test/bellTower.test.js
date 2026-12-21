import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE, floorBelow, jumpHeight, overlaps, topOf, bottomOf } from '../src/physics.js';
import { BellSim, BELLS, LEDGES, COINS, BARRELS, BARREL, SWIM, WATER, START, LANTERN, SECRET, ropeTop } from '../src/bellWorld.js';

const STEP = 1 / 120;
const ledge = (look, near) => LEDGES.find((l) => l.look === look && overlaps(l, near[0], near[1], 0.01));

/** A sim with the water already at `level`. */
function tower(level) {
  const sim = new BellSim();
  sim.reset(level);
  return sim;
}

/** Wren stands (or floats) at (x, z), then runs towards (dx, dz) holding jump. Where does she end up? */
function leap(sim, x, z, dx, dz, seconds = 1.6) {
  const body = new Body(), y = floorBelow(sim.world, x, z, 40, MOVE.radius * 0.75).y;
  body.place(x, y + 0.02, z);
  for (let t = 0; t < 0.2; t += STEP) body.step(STEP, { x: 0, z: 0 }, sim.world);
  body.pressJump();
  for (let t = 0; t < seconds; t += STEP) { sim.update(STEP); body.step(STEP, { x: dx, z: dz }, sim.world); }
  return body;
}

test('ringing a bell brings the water to its mark, up or down, and the barrels float on it', () => {
  const sim = tower(WATER.start);
  assert.equal(sim.ring(0), true);
  for (let t = 0; t < 2; t += STEP) sim.update(STEP);
  assert.ok(sim.water > WATER.start + 2 && sim.water < BELLS[0].level, 'rises steadily');
  for (let t = 0; t < 10; t += STEP) sim.update(STEP);
  assert.equal(sim.water, BELLS[0].level);
  for (const b of sim.barrels) assert.ok(Math.abs(b.top - (sim.water + BARREL.float)) < 1e-9);
  assert.equal(sim.ring(0), false, 'ringing the same bell again changes nothing');
  sim.ring(2);
  for (let t = 0; t < 20; t += STEP) sim.update(STEP);
  sim.ring(1);
  for (let t = 0; t < 20; t += STEP) sim.update(STEP);
  assert.equal(sim.water, BELLS[1].level, 'and back down');
});

test('she floats in the water, and rises with it', () => {
  const sim = tower(BELLS[0].level), body = new Body();
  body.place(0, 9, 0);
  for (let t = 0; t < 2; t += STEP) { sim.update(STEP); body.step(STEP, { x: 0, z: 0 }, sim.world); }
  assert.ok(Math.abs(body.pos.y - (BELLS[0].level - SWIM)) < 0.02);
  sim.ring(1);
  for (let t = 0; t < 6; t += STEP) { sim.update(STEP); body.step(STEP, { x: 0, z: 0 }, sim.world); }
  assert.ok(Math.abs(body.pos.y - (BELLS[1].level - SWIM)) < 0.02, `at ${body.pos.y}`);
});

test('the climb: each ledge can be reached from the water once its bell has rung, and not before', () => {
  const west = ledge('ledge', [-6, 0]), east = ledge('ledge', [6, 0]), belfry = ledge('belfry', [0, -5]);
  // From the water, swimming west towards the west ledge.
  assert.equal(leap(tower(BELLS[0].level), -3.2, 0, -1, 0).on, west);
  assert.notEqual(leap(tower(WATER.start), -3.2, 0, -1, 0).on, west);
  // East, to the east ledge.
  assert.equal(leap(tower(BELLS[1].level), 3.2, -1, 1, 0).on, east);
  assert.notEqual(leap(tower(BELLS[0].level), 3.2, -1, 1, 0).on, east);
  // The belfry: not from the water, even at the top...
  assert.notEqual(leap(tower(BELLS[2].level), 0, -0.6, 0, -1).on, belfry);
  // ...but from a barrel.
  const b = BARRELS[1];
  assert.equal(leap(tower(BELLS[2].level), b.x, b.z, 0, -1).on, belfry);
});

test('no ledge can be reached a stage early, even from a barrel', () => {
  const reach = jumpHeight(1) + MOVE.step;
  const levels = [WATER.start, ...BELLS.map((b) => b.level)];
  const next = [ledge('ledge', [-6, 0]), ledge('ledge', [6, 0]), LEDGES.find((l) => topOf(l) === 14.5), ledge('belfry', [0, -5])];
  levels.forEach((w, i) => {
    if (i === 0) return;
    const best = w + BARREL.float + reach; // the highest she can get at this level
    // The stage after next is always out of reach.
    if (next[i + 1]) assert.ok(topOf(next[i + 1]) > best, `level ${w}: ${next[i + 1].look} at ${topOf(next[i + 1])} vs ${best.toFixed(2)}`);
  });
  // The belfry is out of reach from the water alone at the top.
  assert.ok(topOf(ledge('belfry', [0, -5])) > BELLS[2].level - SWIM + reach);
});

test('the steps up to the south ledge are all jumpable', () => {
  const tops = [ledge('ledge', [6, 0]), ledge('step', [6, 6]), ledge('step', [3.5, 6]), LEDGES.find((l) => topOf(l) === 14.5)].map(topOf);
  for (let i = 1; i < tops.length; i++) assert.ok(tops[i] - tops[i - 1] < jumpHeight(1), `step ${i}`);
});

test('every bell can be rung from its ledge, and the lower bells from the water above them', () => {
  const sim = new BellSim();
  BELLS.forEach((b, i) => {
    assert.equal(sim.ropeAt({ x: b.x, y: b.ledge, z: b.z }), i, `bell ${i} from its ledge`);
    // Coming back here after a fall: on the ledge, clear of the rope.
    assert.equal(floorBelow(sim.world, b.spot[0], b.spot[1], b.ledge + 0.1, 0.4).y, b.ledge, `bell ${i}'s spot is on its ledge`);
    assert.equal(sim.ropeAt({ x: b.spot[0], y: b.ledge, z: b.spot[1] }), -1);
    const above = BELLS[i + 1];
    if (above) assert.equal(sim.ropeAt({ x: b.x, y: above.level - SWIM, z: b.z }), i, `bell ${i} from the water at the next mark`);
    // And standing on its ledge, under nothing.
    const over = LEDGES.filter((l) => l.look !== 'floor' && overlaps(l, b.x, b.z, 0.4) && bottomOf(l) > b.ledge);
    for (const l of over) assert.ok(bottomOf(l) > ropeTop(b) + 0.5, `room above bell ${i}`);
  });
});

test('every coin can be picked up at some water level, and none is inside anything', () => {
  const levels = [WATER.start, ...BELLS.map((b) => b.level)], reach = jumpHeight(1) + 0.7;
  for (const c of COINS) {
    const ok = levels.some((w) => {
      const sim = tower(w), floor = floorBelow(sim.world, c.x, c.z, c.y, 0.3).y;
      return c.y - floor > 0.3 && c.y - floor < reach;
    });
    assert.ok(ok, `coin ${c.id} at ${c.x}, ${c.y}, ${c.z}`);
    const sim = new BellSim();
    for (const s of sim.solids) {
      if (s.look === 'barrel') continue;
      assert.ok(!(overlaps(s, c.x, c.z, 0.2) && c.y > bottomOf(s) - 0.3 && c.y < topOf(s) + 0.3), `coin ${c.id} is inside ${s.look}`);
    }
  }
});

test('the start, the lantern and the secret are where they should be', () => {
  const sim = new BellSim();
  assert.equal(floorBelow(sim.world, START.x, START.z, START.y + 0.1).y, START.y);
  assert.equal(floorBelow(sim.world, LANTERN.x, LANTERN.z, 30).y, LANTERN.y);
  // The secret ember sits too high to jump to from the belfry.
  assert.ok(SECRET.y - 1 > LANTERN.y + jumpHeight(1) + MOVE.step);
});

test('the eel winds round the tower at the water\'s surface, never through the walls or anything standing out of the water', async () => {
  const { Eel, EEL, TOWER } = await import('../src/bellWorld.js');
  for (const level of [WATER.start, BELLS[0].level, BELLS[1].level, BELLS[2].level]) {
    const sim = tower(level), eel = new Eel();
    const away = { x: 0, y: 30, z: 0, swimming: false };
    let seen = new Set();
    for (let t = 0; t < 60; t += 1 / 30) {
      eel.update(1 / 30, sim, away);
      assert.ok(Math.abs(eel.x) < TOWER.half - EEL.r + 0.01 && Math.abs(eel.z) < TOWER.half - EEL.r + 0.01, `inside the walls (water at ${level})`);
      for (const s of sim.solids) {
        const top = s.top ?? s.max[1], bottom = s.bottom ?? s.min[1];
        if (top < sim.water - 0.3 || bottom > sim.water) continue;
        assert.ok(!overlaps(s, eel.x, eel.z, EEL.r - 0.05), `out of a ${s.look} (water at ${level})`);
      }
      seen.add(`${Math.round(eel.x / 3)},${Math.round(eel.z / 3)}`);
    }
    assert.ok(seen.size >= 4, `it gets about (water at ${level})`);
  }
});

test('the eel comes for her when she swims near, bites, then keeps away; she can outswim it, and is safe out of the water', async () => {
  const { Eel, EEL } = await import('../src/bellWorld.js');
  const sim = tower(BELLS[0].level);
  // Swimming still, near it: it comes and bites, then swims off.
  let eel = new Eel(), wren = { x: 0, y: sim.water - 0.55, z: 3, swimming: true }, bit = false, t = 0;
  eel.x = -3; eel.z = -1;
  for (; t < 10 && !bit; t += 1 / 30) bit = eel.update(1 / 30, sim, wren);
  assert.ok(bit && t < 4, 'it bites a swimmer who stays put');
  for (let k = 0; k < 60; k++) assert.equal(eel.update(1 / 30, sim, wren), false, 'not straight away again');
  assert.ok(Math.hypot(eel.x - wren.x, eel.z - wren.z) > 2, 'it swims off');
  // Out of the water (on a ledge or a barrel), it doesn't come for her.
  eel = new Eel();
  wren = { x: -4, y: 6, z: -1, swimming: false };
  eel.x = -3; eel.z = 1;
  for (let k = 0; k < 300; k++) assert.equal(eel.update(1 / 30, sim, wren), false);
  // She swims faster than it chases.
  assert.ok(EEL.chase < MOVE.speed * 0.6, 'she can get away');
});
