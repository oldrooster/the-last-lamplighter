// The Tangled Jungle: through the West Gate, along the path, into the clearing and up the temple,
// all on foot, and every coin where she can reach it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { groundHeight, keepOnDyke, LANE, WEST_GATE } from '../src/meadow.js';
import {
  JUNGLE_O, R, SEAM_X, PATH, WEST_PATH_Z, ARRIVE, TEMPLE, TEMPLE_TOP, JUNGLE_COINS, JUNGLE_GAMES, keepInJungle, inJungle,
} from '../src/jungleWorld.js';

// (no browser here: a canvas that draws nothing will do for the textures)
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
globalThis.window ??= { innerWidth: 1000 };
const { buildMeadow } = await import('../src/meadow.js');
const { buildJungle } = await import('../src/jungle.js');
const meadow = buildMeadow();
meadow.west.unlock(true);
const jungle = buildJungle();
const DT = 1 / 120;

/** Walks a body through waypoints (world), as the game would move her. Returns where she ended up. */
function walk(b, points, { jumpAt = () => false, limit = 120 } = {}) {
  let i = 0, t = 0;
  while (i < points.length && t < limit) {
    const [px, pz] = points[i], dx = px - b.pos.x, dz = pz - b.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.5) { i++; continue; }
    const inJ = b.pos.x < SEAM_X;
    if (jumpAt(b) && b.grounded) b.pressJump(); else b.releaseJump();
    b.step(DT, { x: dx / d, z: dz / d }, inJ ? jungle.world : meadow.world);
    if (inJ) keepInJungle(b.pos, b.vel);
    else if (b.pos.z < LANE.z0) keepOnDyke(b.pos, b.vel);
    assert.ok(b.pos.y > -0.6, `she has fallen into the water at ${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)}`);
    t += DT;
  }
  return { reached: i === points.length, t };
}

test('the path from the West Gate into the jungle is dry, unbroken, and gentle', () => {
  let last = groundHeight(WEST_GATE.x + 1, WEST_PATH_Z);
  const pts = [[WEST_GATE.x + 1, WEST_PATH_Z], ...PATH, [ARRIVE.x + JUNGLE_O.x, ARRIVE.z + JUNGLE_O.z]];
  for (let s = 0; s < pts.length - 1; s++) {
    const [ax, az] = pts[s], [bx, bz] = pts[s + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.25);
    for (let k = 1; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n, h = groundHeight(x, z);
      assert.ok(h > 0.2, `the path dips into the water at ${x.toFixed(1)}, ${z.toFixed(1)} (${h.toFixed(2)})`);
      assert.ok(Math.abs(h - last) < 0.12, `a step in the path at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      last = h;
    }
  }
});

test('the clearing is dry land, all the way to its edge', () => {
  for (let a = 0; a < Math.PI * 2; a += 0.1) {
    for (let r = 0; r <= R; r += 2) {
      const x = JUNGLE_O.x + Math.cos(a) * r, z = JUNGLE_O.z + Math.sin(a) * r;
      assert.ok(groundHeight(x, z) > 0.3, `water inside the clearing at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
});

test('she can walk from the Meadow, through the West Gate, into the jungle and up the temple', () => {
  const b = new Body(WEST_GATE.x + 4, groundHeight(WEST_GATE.x + 4, WEST_PATH_Z) + 0.05, WEST_PATH_Z);
  const foot = { x: JUNGLE_O.x + TEMPLE.x + TEMPLE.tiers[0] / 2 + 3, z: JUNGLE_O.z + TEMPLE.z };
  const top = { x: JUNGLE_O.x + TEMPLE.x + 1.5, z: JUNGLE_O.z + TEMPLE.z };
  const route = [...PATH, [ARRIVE.x + JUNGLE_O.x, ARRIVE.z + JUNGLE_O.z], [foot.x, foot.z]];
  const r = walk(b, route);
  assert.ok(r.reached, `stuck at ${b.pos.x.toFixed(1)}, ${b.pos.z.toFixed(1)}`);
  assert.ok(inJungle(b.pos.x, b.pos.z));
  // Up the stair (no jumping needed).
  const up = walk(b, [[top.x, top.z]], { limit: 20 });
  assert.ok(up.reached, `stuck on the stair at ${b.pos.x.toFixed(1)}, ${b.pos.y.toFixed(1)}, ${b.pos.z.toFixed(1)}`);
  const y0 = groundHeight(JUNGLE_O.x + TEMPLE.x, JUNGLE_O.z + TEMPLE.z);
  assert.ok(Math.abs(b.pos.y - (y0 + TEMPLE_TOP)) < 0.1, `she is not on top: ${b.pos.y.toFixed(2)}`);
});

test('the edge holds her in: the clearing and the path, nowhere else', () => {
  const p = { x: JUNGLE_O.x - R - 3, y: 0, z: JUNGLE_O.z }, v = { x: -5, y: 0, z: 1 };
  assert.ok(keepInJungle(p, v));
  assert.ok(Math.hypot(p.x - JUNGLE_O.x, p.z - JUNGLE_O.z) <= R + 1e-6);
  assert.ok(v.x >= 0 && v.z === 1); // (she slides along it)
  const onPath = { x: PATH[1][0], y: 0, z: PATH[1][1] };
  assert.equal(keepInJungle(onPath, { x: 0, y: 0, z: 0 }), false);
});

test('every coin is in the open, at a height she can reach', () => {
  const solids = jungle.world.solids;
  for (const c of JUNGLE_COINS) {
    const wx = c.x + JUNGLE_O.x, wz = c.z + JUNGLE_O.z;
    assert.ok(Math.hypot(c.x, c.z) < R - 1, `coin ${c.id} is outside the clearing`);
    // Whatever she stands on there: the ground, or the top of the temple box under it.
    let floor = groundHeight(wx, wz);
    for (const s of solids) {
      if (s.kind === 'cyl') assert.ok(Math.hypot(wx - s.x, wz - s.z) > s.r + 0.3 || s.top < c.y - 1.2, `coin ${c.id} is inside something`);
      else if (!s.o && wx > s.min[0] && wx < s.max[0] && wz > s.min[2] && wz < s.max[2]) floor = Math.max(floor, s.max[1]);
    }
    const lift = c.y - floor;
    assert.ok(lift > 0.5 && lift < 1.3, `coin ${c.id} is ${lift.toFixed(2)} m above where she stands`);
  }
});

test('the archways stand at the edge, out of the way of the coins and the temple', () => {
  for (const g of JUNGLE_GAMES) {
    assert.ok(Math.abs(Math.hypot(g.x, g.z) - (R - 0.6)) < 0.01);
    assert.ok(Math.hypot(g.x - TEMPLE.x, g.z - TEMPLE.z) > TEMPLE.tiers[0]);
    for (const c of JUNGLE_COINS) assert.ok(Math.hypot(g.x - c.x, g.z - c.z) > 3, `coin ${c.id} is in archway ${g.id}`);
  }
  assert.ok(MOVE.step > 0.27, 'the stair steps are a quarter of a tier, within a step');
});
