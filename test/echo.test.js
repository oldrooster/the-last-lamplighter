// The Echo Stones: chambers of carved stones that ring a tune; step on them in the same order and
// the slab sinks. Real physics for the bot and the secret.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { EchoSim, ROOMS, PASSAGES, COINS, STACK, STEP, SECRET, LANTERN, START, PAR_TIME, inside, keepInEcho } from '../src/echoWorld.js';

const DT = 1 / 120;

test('each chamber is harder than the last: a longer or quicker tune, never the same stone twice running', () => {
  ROOMS.forEach((r, k) => {
    for (let i = 1; i < r.tune.length; i++) assert.notEqual(r.tune[i], r.tune[i - 1]);
    assert.ok(r.tune.every((j) => j >= 0 && j < r.n));
    if (k) assert.ok(r.tune.length >= ROOMS[k - 1].tune.length && r.beat < ROOMS[k - 1].beat);
  });
  assert.ok(ROOMS[0].tune.length === 3 && ROOMS[4].tune.length === 5);
  assert.ok(ROOMS[4].stones.some((s) => s.top > 1), 'the last chamber’s stones are raised');
});

test('the stones, shelves and rocks are all in the open, and apart from each other', () => {
  const all = [...ROOMS.flatMap((r) => [...r.stones, { ...r.dais, r: 1.05 }, ...r.shelves]), STACK, STEP];
  for (const s of all) assert.ok(inside(s.x, s.z, s.r + 0.3), JSON.stringify(s));
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j], gap = Math.hypot(a.x - b.x, a.z - b.z) - a.r - b.r;
    if (!((a === STACK && b === STEP) || (a === STEP && b === STACK))) assert.ok(gap > 0.9, `${JSON.stringify(a)} ${JSON.stringify(b)}`);
  }
  for (const c of COINS) assert.ok(inside(c.x, c.z, 0.5), JSON.stringify(c));
  assert.ok(COINS.length >= 25);
});

test('a slab stops her until its chamber’s tune is stepped, and a wrong stone costs her', () => {
  const sim = new EchoSim(), r = ROOMS[0], b = new Body();
  // Walk at the shut slab: it stops her.
  b.place(r.x, 0.05, r.z);
  const dx = r.door.x - r.x, dz = r.door.z - r.z, l = Math.hypot(dx, dz);
  for (let t = 0; t < 4; t += DT) { b.step(DT, { x: dx / l, z: dz / l }, sim.world); keepInEcho(b.pos, b.vel); }
  assert.ok(Math.hypot(b.pos.x - r.x, b.pos.z - r.z) < r.r, 'got through the shut slab');
  // A wrong stone, once the tune has played.
  sim.playTune();
  for (let t = 0; t < 5; t += DT) sim.update(DT, null);
  assert.equal(sim.phase, 'listen');
  const wrong = r.stones.find((s) => s.j !== r.tune[0]);
  const ev = sim.update(DT, { grounded: true, pos: { x: wrong.x, y: wrong.top, z: wrong.z } });
  assert.deepEqual(ev, [{ wrong: wrong.j }]);
  // ...and the tune plays again by itself.
  let rang = 0;
  for (let t = 0; t < 5; t += DT) rang += sim.update(DT, null).filter((e) => 'ring' in e).length;
  assert.equal(rang, r.tune.length);
});

/** Walks (and jumps where it must) to (x, z), standing on whatever is there. Returns false if it takes too long. */
function walkTo(b, sim, x, z, events, top = 0) {
  for (let t = 0; t < 8; t += DT) {
    const dx = x - b.pos.x, dz = z - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.25 && b.grounded && Math.abs(b.pos.y - top) < 0.1) return t;
    if (top > b.pos.y + 0.3 && b.grounded && d < 2.4) b.pressJump();
    b.step(DT, d < 0.25 ? { x: 0, z: 0 } : { x: dx / Math.max(d, 1), z: dz / Math.max(d, 1) }, sim.world);
    keepInEcho(b.pos, b.vel);
    events.push(...sim.update(DT, b));
    if (b.vel.y < 0 && !b.held) b.releaseJump();
  }
  return false;
}

test('a bot steps every tune right, through every chamber, to the lantern, well inside the target time', () => {
  const sim = new EchoSim(), b = new Body(), events = [];
  b.place(START.x, 0.05, START.z);
  let time = 0;
  const go = (x, z, top = 0) => { const t = walkTo(b, sim, x, z, events, top); assert.ok(t !== false, `stuck going to ${x}, ${z} at ${JSON.stringify(b.pos)}`); time += t; };
  for (const r of ROOMS) {
    go(r.dais.x, r.dais.z, 0.15);
    // Listen to it, then step it: each stone by way of the middle (none in the way).
    while (sim.phase === 'playing') { events.push(...sim.update(DT, b)); b.step(DT, { x: 0, z: 0 }, sim.world); time += DT; }
    for (const j of r.tune) {
      go(r.x, r.z);
      const s = r.stones[j];
      go(s.x, s.z, s.top);
    }
    assert.ok(sim.doors[r.k].off, `chamber ${r.k} still shut: ${JSON.stringify(events.slice(-6))}`);
    go(r.x, r.z);
    go(r.door.x, r.door.z);
  }
  go(LANTERN.x, LANTERN.z);
  assert.equal(events.filter((e) => 'wrong' in e).length, 0, 'stepped on a wrong stone on the way');
  assert.equal(sim.phase, 'done');
  assert.ok(time < PAR_TIME * 0.8, `${time.toFixed(1)} s`);
  console.log(`  bot finished the Echo Stones in ${time.toFixed(1)} s (target ${PAR_TIME} s)`);
});

function climb(double) {
  MOVE.airJumps = double ? 1 : 0;
  const sim = new EchoSim(), b = new Body(), dx = STACK.x - STEP.x, dz = STACK.z - STEP.z, l = Math.hypot(dx, dz);
  b.place(STEP.x - (dx / l) * 0.3, STEP.top + 0.05, STEP.z - (dz / l) * 0.3);
  for (let t = 0; t < 0.2; t += DT) b.step(DT, { x: 0, z: 0 }, sim.world);
  let jumps = 0;
  for (let t = 0; t < 3; t += DT) {
    if (jumps === 0 && b.grounded) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    const over = Math.hypot(b.pos.x - STACK.x, b.pos.z - STACK.z) < STACK.r * 0.6;
    b.step(DT, over ? { x: 0, z: 0 } : { x: dx / l, z: dz / l }, sim.world);
    if (jumps && b.grounded && t > 0.3) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - STACK.top) < 0.12;
}

test('the secret is up on a column of rock: one jump from the step beside it falls short, two get there', () => {
  assert.equal(climb(false), false);
  assert.equal(climb(true), true);
  assert.ok(SECRET.y > STACK.top && SECRET.y < STACK.top + 1.2);
  assert.ok(PASSAGES.length === ROOMS.length + 1);
});

test('the last stone of a tune lights up too, as the slab sinks', async () => {
  const { EchoSim, ROOMS, DAIS } = await import('../src/echoWorld.js');
  const sim = new EchoSim(), r = ROOMS[0];
  const on = (x, z, y) => ({ grounded: true, pos: { x, y, z } });
  sim.update(0.1, on(r.dais.x, r.dais.z, DAIS.top));
  for (let t = 0; t < 20 && sim.phase !== 'listen'; t += 0.05) sim.update(0.05, null);
  for (const j of r.tune) {
    const st = r.stones.find((s) => s.j === j);
    sim.update(0.05, on(st.x, st.z, st.top));
    sim.update(0.05, null);
  }
  const last = r.tune[r.tune.length - 1];
  assert.equal(sim.room, 1);
  assert.equal(sim.litRoom, 0);
  assert.ok(sim.lit.has(last));
});
