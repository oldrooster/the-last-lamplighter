// The lands beyond the jungle: the Misty Falls and the Badlands. Out of the jungle through each
// gate and along its path into the land, all on foot with the real physics; the gates hold when
// shut; the ground meets the jungle's and the Meadow's with no seam; every coin can be reached; the
// stepping stones to the Falls' great lantern take jumps; and the stair up the mesa climbs to the top.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE, floorBelow } from '../src/physics.js';
import { R as JR, keepInJungle } from '../src/jungleWorld.js';
import { GATE_BACK, EXITS, OUT, along, fromJungleMiddle } from '../src/outlands.js';
import { FALLS_O, R as FR, ARRIVE as F_ARRIVE, FALLS_COINS, STONES, ISLAND, POOL, WATER, DEEP, keepInFalls } from '../src/fallsWorld.js';
import { BAD_O, R as BR, ARRIVE as B_ARRIVE, BAD_COINS, MESA, MESA_TOP, HOODOOS, keepInBadlands } from '../src/badlandsWorld.js';

globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
globalThis.window ??= { innerWidth: 1000 };
const { groundHeight, westGround } = await import('../src/meadow.js');
const { buildJungle } = await import('../src/jungle.js');
const { buildFalls } = await import('../src/falls.js');
const { buildBadlands } = await import('../src/badlands.js');
const jungle = buildJungle(), falls = buildFalls(), badlands = buildBadlands();
const DT = 1 / 120;
const LANDS = {
  falls: { view: falls, O: FALLS_O, r: FR, arrive: F_ARRIVE, keep: keepInFalls },
  badlands: { view: badlands, O: BAD_O, r: BR, arrive: B_ARRIVE, keep: keepInBadlands },
};

/** From inside the jungle, out along a path to its land's arrival point, as the game moves her. */
function walkOut(id, open) {
  const e = EXITS[id], l = LANDS[id], b = new Body();
  const [sx, sz] = along(e.pts, 0);
  b.place(sx, groundHeight(sx, sz) + 0.05, sz);
  const points = [...e.pts.slice(1), [l.arrive.x + l.O.x, l.arrive.z + l.O.z]];
  let i = 0, inLand = false;
  for (let t = 0; t < 40 && i < points.length; t += DT) {
    const [px, pz] = points[i], dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { i++; continue; }
    if (!inLand && fromJungleMiddle(b.pos.x, b.pos.z) > OUT) inLand = true;
    b.step(DT, { x: dx / d, z: dz / d }, inLand ? l.view.world : jungle.world);
    if (inLand) l.keep(b.pos, b.vel); else keepInJungle(b.pos, b.vel, open ? [e] : []);
  }
  return { reached: i === points.length, b, inLand };
}

for (const id of Object.keys(EXITS)) {
  test(`the path out of the jungle to ${id === 'falls' ? 'the Misty Falls' : 'the Badlands'} is unbroken, and walkable all the way`, () => {
    const e = EXITS[id];
    let last = groundHeight(...along(e.pts, 0));
    for (let s = 0.25; s <= e.length; s += 0.25) {
      const [x, z] = along(e.pts, s), h = groundHeight(x, z);
      assert.ok(Math.abs(h - last) < 0.15, `a step in the path at ${x.toFixed(1)}, ${z.toFixed(1)} (${last.toFixed(2)} to ${h.toFixed(2)})`);
      last = h;
    }
    jungle.gates[id].unlock(true);
    const { reached, b } = walkOut(id, true);
    assert.ok(reached, `she stopped at ${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)}`);
  });
}

test('with the gates shut, she cannot leave the jungle that way', () => {
  for (const id of Object.keys(EXITS)) {
    const fresh = buildJungle(); // (gates locked)
    const e = EXITS[id], b = new Body(), [sx, sz] = along(e.pts, 0);
    b.place(sx, groundHeight(sx, sz) + 0.05, sz);
    for (let t = 0; t < 8; t += DT) {
      const [px, pz] = e.pts[2], dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz);
      b.step(DT, { x: dx / d, z: dz / d }, fresh.world);
      keepInJungle(b.pos, b.vel, []);
    }
    assert.ok(fromJungleMiddle(b.pos.x, b.pos.z) <= JR + 0.01, `${id}: she got out to ${fromJungleMiddle(b.pos.x, b.pos.z).toFixed(1)} from the middle`);
  }
});

test('the lands’ ground meets the jungle’s and the Meadow’s with no seam', () => {
  // (the jungle's ground is drawn up to z = -33, the Meadow's up to x = -75; the Falls' and the Badlands' from there on)
  for (let x = -126; x <= -75; x += 0.75) assert.ok(Math.abs(groundHeight(x, -33) - westGround(x, -33)) < 1e-6, `a seam at ${x}, -33`);
  for (let x = -126; x <= -86; x += 0.75) assert.ok(Math.abs(groundHeight(x, -118) - westGround(x, -118)) < 1e-6, `a seam at ${x}, -118`);
  for (let z = -33; z <= 38; z += 0.75) {
    const h = groundHeight(-75, z), h2 = groundHeight(-74.99, z);
    assert.ok(Math.abs(h - h2) < 0.02, `a seam at -75, ${z}`);
  }
});

test('every coin in both lands can be reached: just over the ground, or just over something to stand on', () => {
  for (const [name, coins, l] of [['falls', FALLS_COINS, LANDS.falls], ['badlands', BAD_COINS, LANDS.badlands]]) {
    assert.equal(new Set(coins.map((c) => c.id)).size, coins.length, `${name}: two coins share an id`);
    for (const c of coins) {
      const wx = c.x + l.O.x, wz = c.z + l.O.z, floor = floorBelow(l.view.world, wx, wz, c.y);
      assert.ok(Math.hypot(c.x, c.z) < l.r - 0.5, `${name} coin ${c.id} is out past the edge`);
      assert.ok(Math.abs(c.y - 0.9 - floor.y) < 0.2, `${name} coin ${c.id} is ${(c.y - floor.y).toFixed(2)} over the floor under it`);
      if (!floor.on) assert.ok(floor.y > WATER || name !== 'falls', `${name} coin ${c.id} is over the water`);
    }
  }
});

/** From standing on `from` (or the ground at `from`), runs at `to` and jumps. Lands on its top? */
function leap(world, [fx, fy, fz], to, drown = -Infinity) {
  MOVE.airJumps = 0;
  const b = new Body();
  b.place(fx, fy + 0.05, fz);
  for (let t = 0; t < 0.3; t += DT) b.step(DT, { x: 0, z: 0 }, world);
  let jumped = false;
  for (let t = 0; t < 3; t += DT) {
    const dx = to.x - b.pos.x, dz = to.z - b.pos.z, d = Math.hypot(dx, dz);
    if (!jumped && b.grounded && d - (to.r ?? 0.6) < 1.7) { b.pressJump(); jumped = true; }
    b.step(DT, d > 0.2 ? { x: dx / d, z: dz / d } : { x: 0, z: 0 }, world);
    if (jumped && b.grounded && t > 0.3) break;
    if (b.pos.y < drown) return false; // (fallen into the pool)
  }
  return b.grounded && Math.abs(b.pos.y - to.top) < 0.05;
}

test('the Falls’ great lantern is on a rock in the deep pool, reached by jumping from stone to stone', () => {
  const w = falls.world, at = (s) => ({ x: s.x + FALLS_O.x, z: s.z + FALLS_O.z, top: s.top, r: s.r });
  // (the water between is over her head: the stones are the only way)
  for (let i = 0; i < STONES.length; i++) {
    const a = i ? STONES[i - 1] : null, s = STONES[i];
    if (a) { const mx = (a.x + s.x) / 2 + FALLS_O.x, mz = (a.z + s.z) / 2 + FALLS_O.z; assert.ok(groundHeight(mx, mz) < DEEP, `the water between stones ${i} and ${i + 1} is shallow`); }
  }
  assert.ok(Math.hypot(ISLAND.x - POOL.x, ISLAND.z - POOL.z) < POOL.r - ISLAND.r - 2);
  // From the shore, onto each stone, then onto the island.
  const s0 = STONES[0], dir = Math.atan2(s0.z - ISLAND.z, s0.x - ISLAND.x);
  let shore = null;
  for (let r = POOL.r - 1; r < POOL.r + 3 && !shore; r += 0.1) {
    const x = ISLAND.x + Math.cos(dir) * r, z = ISLAND.z + Math.sin(dir) * r;
    if (groundHeight(x + FALLS_O.x, z + FALLS_O.z) > WATER + 0.1) shore = [x + FALLS_O.x, groundHeight(x + FALLS_O.x, z + FALLS_O.z), z + FALLS_O.z];
  }
  assert.ok(shore, 'no dry shore by the first stone');
  let from = shore;
  for (const s of [...STONES, ISLAND]) {
    const to = at(s);
    assert.ok(leap(w, from, to, DEEP), `she can't jump onto the ${s === ISLAND ? 'island' : `stone at ${s.x}, ${s.z}`}`);
    from = [to.x, to.top, to.z];
  }
});

test('the stair winds up the mesa to its top, and the low hoodoos can be jumped onto', () => {
  const w = badlands.world, b = new Body();
  const step = (k) => { const a = MESA.a0 + k * MESA.turn, r = MESA.r + 0.85; return [BAD_O.x + MESA.x + Math.cos(a) * r, BAD_O.z + MESA.z + Math.sin(a) * r]; };
  const [sx, sz] = (() => { const a = MESA.a0 - 0.25, r = MESA.r + 2.6; return [BAD_O.x + MESA.x + Math.cos(a) * r, BAD_O.z + MESA.z + Math.sin(a) * r]; })();
  b.place(sx, groundHeight(sx, sz) + 0.05, sz);
  const points = [...Array.from({ length: MESA.steps }, (_, k) => step(k)), [BAD_O.x + MESA.x + 1.5, BAD_O.z + MESA.z]];
  let i = 0;
  for (let t = 0; t < 40 && i < points.length; t += DT) {
    const [px, pz] = points[i], dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.45) { i++; continue; }
    b.step(DT, { x: dx / d, z: dz / d }, w);
  }
  assert.equal(i, points.length, `she stopped on the stair at ${b.pos.y.toFixed(2)} high`);
  assert.ok(Math.abs(b.pos.y - MESA_TOP) < 0.05, `she ended ${b.pos.y.toFixed(2)} high, not on top (${MESA_TOP})`);
  const low = HOODOOS.filter((h) => h.h < 2.2);
  assert.equal(low.length, 2);
  for (const h of low) {
    const top = groundHeight(h.x + BAD_O.x, h.z + BAD_O.z) + h.h, x = h.x + BAD_O.x + 3, z = h.z + BAD_O.z;
    assert.ok(leap(w, [x, groundHeight(x, z), z], { x: h.x + BAD_O.x, z: h.z + BAD_O.z, top, r: h.r }), `she can't jump onto the hoodoo at ${h.x}, ${h.z}`);
  }
});

test('the paths out leave the jungle on its edge, through their gates', () => {
  for (const e of Object.values(EXITS)) {
    assert.ok(Math.abs(fromJungleMiddle(e.gate.x, e.gate.z) - (JR + GATE_BACK)) < 0.1, 'set back in the gap in the trees');
    assert.ok(fromJungleMiddle(...e.pts[0]) < JR - 1.5);
    const [ex, ez] = e.pts.at(-1);
    const land = e.id === 'falls' ? LANDS.falls : LANDS.badlands;
    assert.ok(Math.hypot(ex - land.O.x, ez - land.O.z) < land.r - 2, 'the path ends inside its land');
  }
});

test('from the Falls she can walk down the river, wading or along its banks, right to the lip of the Meadow’s waterfall', async () => {
  const { riverWalk, upperRiver } = await import('../src/upperRiver.js');
  const { FALLS_LIP } = await import('../src/meadow.js');
  const { Body: B } = await import('../src/physics.js');
  const walk = riverWalk(FALLS_LIP), { pts } = upperRiver(FALLS_LIP), world = falls.world;
  // Wading down the middle, start to end: always standing in the water, never through the bed.
  const b = new B();
  b.place(pts[0].x, pts[0].y + 0.5, pts[0].z);
  let i = 0, lowest = 0;
  for (let t = 0; t < 60 && i < pts.length - 1; t += 1 / 120) {
    while (i < pts.length - 1 && Math.hypot(pts[i].x - b.pos.x, pts[i].z - b.pos.z) < 1) i++;
    const dx = pts[i].x - b.pos.x, dz = pts[i].z - b.pos.z, l = Math.hypot(dx, dz) || 1;
    b.step(1 / 120, { x: dx / l * 0.6, z: dz / l * 0.6 }, world);
    if (b.grounded) lowest = Math.min(lowest, b.pos.y - walk.near(b.pos.x, b.pos.z).y);
  }
  assert.ok(i >= pts.length - 2, `she got stuck ${pts.length - i} points from the lip`);
  assert.ok(lowest > -0.8, `she sank ${lowest.toFixed(2)} m below the water`);
  assert.ok(walk.near(b.pos.x, b.pos.z).toLip < 2);
  // Up on a bank, half way down: dry, above the water.
  const p = pts[Math.floor(pts.length / 2)], q = pts[Math.floor(pts.length / 2) + 1], yaw = Math.atan2(q.x - p.x, q.z - p.z);
  const c = new B();
  c.place(p.x + Math.cos(yaw) * (p.half + 1), p.y + 3, p.z - Math.sin(yaw) * (p.half + 1));
  for (let t = 0; t < 2; t += 1 / 120) c.step(1 / 120, { x: 0, z: 0 }, world);
  assert.ok(c.grounded && c.pos.y > p.y + 0.5, `on the bank she is at ${c.pos.y.toFixed(2)}, the water at ${p.y.toFixed(2)}`);
  // And there's room to walk there; out past the banks, there isn't.
  assert.ok(walk.near(c.pos.x, c.pos.z).d <= walk.near(c.pos.x, c.pos.z).room);
  assert.ok(walk.near(p.x + Math.cos(yaw) * (p.half + 6), p.z - Math.sin(yaw) * (p.half + 6)).d > walk.near(p.x, p.z).room);
});

test('the river forks: the Log Flume’s archway stands over its branch, and the main river runs on out of the basin', async () => {
  const { FORK, FALLS_GAMES: G, RIVER } = await import('../src/fallsWorld.js');
  const { nearLine } = await import('../src/jungleWorld.js');
  const flume = G.find((g) => g.id === 'flume');
  assert.ok(nearLine(FORK, flume.x, flume.z).d < 1, 'the flume is not over the branch');
  assert.ok(nearLine(RIVER, flume.x, flume.z).d > 8, 'the flume is still over the main river');
});
