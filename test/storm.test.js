// The Dust Storm: across the flats in a dust storm, lighting the beacons in turn. Gusts blow her
// away unless she's in the lee of a rock (or leaning hard into them). Real physics.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { StormSim, ROUTE, BEACONS, BEACON, ROCKS, CACTI, COINS, STACK, STEP, SECRET, LANTERN, START, WIND, PAR_TIME, gustAt, sheltered, keepInStorm, nearRoute, groundAt } from '../src/stormWorld.js';

const DT = 1 / 120;

test('each gust is warned of first: a moan and thickening dust, then the gust', () => {
  let warnedAt = -1, blewAt = -1;
  for (let t = 0; t < WIND.period; t += 0.01) {
    const g = gustAt(t);
    if (g.warn > 0 && warnedAt < 0) warnedAt = t;
    if (g.blow > 0 && blewAt < 0) blewAt = t;
  }
  assert.ok(warnedAt > 0 && blewAt - warnedAt > 1.2, `warned at ${warnedAt}, blew at ${blewAt}`);
  assert.ok(WIND.calm > 2.5, 'a fair calm between gusts');
});

test('the lee of every rock is out of the wind; its windward side is not', () => {
  for (const r of ROCKS) {
    assert.ok(sheltered(r.x + WIND.x * (r.r + 1), r.z + WIND.z * (r.r + 1)), `behind the rock at ${r.x}, ${r.z}`);
    assert.ok(!sheltered(r.x - WIND.x * (r.r + 1), r.z - WIND.z * (r.r + 1)), `in front of the rock at ${r.x}, ${r.z}`);
  }
});

/** Lets the storm run for `secs` with her at (x, z), walking `wish`. Where does she end up? */
function stand(x, z, secs, wish = { x: 0, z: 0 }) {
  const sim = new StormSim(), b = new Body();
  sim.world.solids = sim.world.solids.filter((s) => !CACTI.some((c) => c.x === s.x && c.z === s.z)); // (open flats: how far the gust alone takes her)
  b.place(x, groundAt(x, z) + 0.05, z);
  sim.t = WIND.calm; // (just as a gust gathers)
  for (let t = 0; t < secs; t += DT) { sim.update(DT, b); b.step(DT, wish, sim.world); keepInStorm(b.pos, b.vel); }
  return b;
}

test('a gust blows her right off the way; in a rock’s lee she doesn’t move; leaning into it, she holds on', () => {
  const r = ROCKS[4], ox = r.x + 8, oz = r.z + 5; // (out in the open, clear of the rocks)
  const blown = stand(ox, oz, WIND.warn + WIND.blow);
  assert.ok(Math.hypot(blown.pos.x - ox, blown.pos.z - oz) > 6, 'the gust barely moved her');
  const lx = r.x + WIND.x * (r.r + 1.2), safe = stand(lx, r.z, WIND.warn + WIND.blow); // (and behind it)
  assert.ok(Math.hypot(safe.pos.x - lx, safe.pos.z - r.z) < 0.3, 'blown about behind the rock');
  const lean = stand(ox, oz, WIND.warn + WIND.blow, { x: -WIND.x, z: -WIND.z });
  const back = (lean.pos.x - ox) * WIND.x + (lean.pos.z - oz) * WIND.z; // (how far downwind)
  assert.ok(back < 2, `leaning into it she was still blown ${back.toFixed(1)} m`);
});

test('all along the way there’s a rock to shelter behind, never far off; and cactus downwind of it', () => {
  let since = 0, last = null;
  for (let i = 1; i < ROUTE.length; i++) {
    const [ax, az] = ROUTE[i - 1], [bx, bz] = ROUTE[i], len = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d < len; d += 1) {
      const x = ax + ((bx - ax) * d) / len, z = az + ((bz - az) * d) / len;
      if (last) since += Math.hypot(x - last[0], z - last[1]);
      last = [x, z];
      const near = ROCKS.some((r) => Math.hypot(r.x + WIND.x * (r.r + 1) - x, r.z - z) < 5);
      if (near) since = 0;
      assert.ok(since < 16, `${since.toFixed(0)} m of open ground with no shelter, near ${x.toFixed(0)}, ${z.toFixed(0)}`);
    }
  }
  const west = CACTI.filter((c) => c.x < nearRoute(c.x, c.z).x).length;
  assert.ok(CACTI.length > 25 && west > CACTI.length * 0.65, `${CACTI.length} cactus, ${west} to the west`);
  assert.ok(CACTI.every((c) => nearRoute(c.x, c.z).d >= 4), 'cactus on the way itself');
});

test('the coins and beacons are all out in the open, none inside rock or cactus', () => {
  assert.ok(COINS.length >= 24, `${COINS.length} coins`);
  for (const c of [...COINS, ...BEACONS]) {
    for (const s of [...ROCKS, STACK, STEP, ...CACTI]) assert.ok(Math.hypot(s.x - c.x, s.z - c.z) > s.r + 0.5, `${JSON.stringify(c)} is in ${JSON.stringify(s)}`);
  }
});

/** Jumps from the low step towards the stack (twice, if `double`). On top? */
function climb(double) {
  MOVE.airJumps = double ? 1 : 0;
  const sim = new StormSim(), b = new Body(), dx = STACK.x - STEP.x, dz = STACK.z - STEP.z, l = Math.hypot(dx, dz);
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

test('the secret is up on a tall stack of rock: one jump from the step beside it falls short, two get there', () => {
  assert.equal(climb(false), false);
  assert.equal(climb(true), true);
  assert.ok(Math.abs(SECRET.y - STACK.top - 1) < 0.01);
});

test('a simple bot can cross the storm, lighting every beacon, without getting pricked', () => {
  const sim = new StormSim(), b = new Body();
  b.place(START.x, groundAt(START.x, START.z) + 0.05, START.z);
  let leg = 1, pricks = 0, t = 0, hiding = null;
  const goal = () => (leg < ROUTE.length ? { x: ROUTE[leg][0], z: ROUTE[leg][1] } : LANTERN);
  for (; t < 200; t += DT) {
    const g = sim.now, p = b.pos;
    // When a gust gathers, out in the open, get in behind the nearest rock, if there's one near; else lean into it.
    if (g.warn > 0 && !hiding && !sheltered(p.x, p.z)) {
      const r = ROCKS.map((q) => ({ q, x: q.x + WIND.x * (q.r + 1.1), z: q.z })).sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z))[0];
      hiding = Math.hypot(r.x - p.x, r.z - p.z) < 9 ? r : 'lean';
    }
    if (g.warn === 0) hiding = null;
    let to = goal();
    if (hiding && hiding !== 'lean') to = hiding;
    let wx = to.x - p.x, wz = to.z - p.z;
    const l = Math.hypot(wx, wz);
    if (hiding && hiding !== 'lean' && l < 0.4) { wx = 0; wz = 0; } else { wx /= l || 1; wz /= l || 1; }
    if (hiding === 'lean' && g.blow > 0) { wx = -WIND.x; wz = -WIND.z; }
    sim.update(DT, b);
    b.step(DT, { x: wx, z: wz }, sim.world);
    keepInStorm(b.pos, b.vel);
    if (sim.beaconNear(b.pos)) sim.lit++;
    if (sim.prickedBy(b.pos)) { pricks++; break; }
    if (leg < ROUTE.length && Math.hypot(ROUTE[leg][0] - p.x, ROUTE[leg][1] - p.z) < 1.5) leg++;
    if (leg >= ROUTE.length && sim.lit === BEACONS.length && Math.hypot(LANTERN.x - p.x, LANTERN.z - p.z) < 2.2) break;
  }
  assert.equal(pricks, 0, `pricked near ${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)}`);
  assert.equal(sim.lit, BEACONS.length, `only ${sim.lit} beacons lit, stopped at ${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)}`);
  assert.ok(t < PAR_TIME * 0.85, `took ${t.toFixed(1)} s, par is ${PAR_TIME}`);
  console.log(`  bot crossed the storm in ${t.toFixed(1)} s (par ${PAR_TIME} s)`);
  assert.ok(BEACON.reach > 1.5);
});
