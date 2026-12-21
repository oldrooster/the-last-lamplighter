import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE, floorBelow } from '../src/physics.js';
import {
  WispSim, ISLANDS, TUSSOCKS, LOGS, LOG, STONES, STONE, MATS, MAT, BOBBERS, BOB, bobTop, COINS,
  START, LANTERN, PILLAR, SECRET, WATER, DEEP, groundAt, wispSpot, CATCH,
} from '../src/wispWorld.js';

const STEP = 1 / 120;

// Everything she stands on along the way, in order. A 'disc' is round (an island, tussock, stone, mat or
// bobbing stone); a 'log' runs from a to b.
const disc = (p, r, top, extra = {}) => ({ kind: 'disc', x: p.x, z: p.z, r, top, ...extra });
const log = (l) => ({ kind: 'log', a: l.a, b: l.b, top: LOG.top });
const isl = (i) => disc(ISLANDS[i], ISLANDS[i].r, ISLANDS[i].top);
const tus = (i) => disc(TUSSOCKS[i], TUSSOCKS[i].r, TUSSOCKS[i].top);
const ROUTE = [
  isl(0), tus(0), tus(1), tus(2), tus(3), isl(1),
  log(LOGS[0]), tus(4), log(LOGS[1]), isl(2),
  ...STONES.map((s) => disc(s, STONE.r, STONE.top)), isl(3),
  ...MATS.slice(0, 4).map((m) => disc(m, MAT.r, MAT.top)), isl(4),
  ...BOBBERS.map((b) => disc(b, BOB.r, BOB.mid + BOB.amp, { bob: b.i })), isl(5),
  log(LOGS[2]), disc(MATS[4], MAT.r, MAT.top), tus(7), isl(6),
];

const ends = (p) => (p.kind === 'log' ? [{ x: p.a[0], z: p.a[1] }, { x: p.b[0], z: p.b[1] }] : null);
/** Where to take off from `a`, towards `b`: near a's edge on that side. */
function takeoff(a, b) {
  const to = centre(b);
  if (a.kind === 'log') {
    const [p, q] = ends(a), d = Math.hypot(q.x - p.x, q.z - p.z);
    return { x: q.x - ((q.x - p.x) / d) * 0.4, z: q.z - ((q.z - p.z) / d) * 0.4 };
  }
  const dx = to.x - a.x, dz = to.z - a.z, d = Math.hypot(dx, dz), k = Math.max(0, a.r - 0.45);
  return { x: a.x + (dx / d) * k, z: a.z + (dz / d) * k };
}
/** Where to aim on `b`: its middle (or a little way onto a log, or onto a big island). */
function centre(b) {
  if (b.kind === 'log') { const [p, q] = ends(b), d = Math.hypot(q.x - p.x, q.z - p.z); return { x: p.x + ((q.x - p.x) / d) * 0.8, z: p.z + ((q.z - p.z) / d) * 0.8 }; }
  return { x: b.x, z: b.z };
}
function aim(a, b) {
  const c = centre(b);
  if (b.kind !== 'disc' || b.r < 3) return c;
  const t = takeoff(a, b), dx = c.x - t.x, dz = c.z - t.z, d = Math.hypot(dx, dz);
  return { x: c.x - (dx / d) * (b.r - 1.2), z: c.z - (dz / d) * (b.r - 1.2) };
}

/** Wren on `a`, jumps (holding jump) and steers for `b`. Returns where she lands. */
function hop(a, b) {
  const sim = new WispSim();
  // For bobbing stones, pick the moment that has the one she's aiming for at the top of its rise as she lands.
  const bob = b.bob ?? (a.bob !== undefined ? a.bob + 1 : undefined);
  if (bob !== undefined) { sim.t = ((Math.PI / 2 + bob * BOB.lag) / (Math.PI * 2)) * BOB.period - 0.6; sim.update(0, null); }
  const from = takeoff(a, b), to = aim(a, b), body = new Body();
  body.place(from.x, floorBelow(sim.world, from.x, from.z, 20).y + 0.02, from.z);
  body.step(STEP, { x: 0, z: 0 }, sim.world);
  body.pressJump();
  let flying = false;
  for (let t = 0; t < 2.5; t += STEP) {
    const dx = to.x - body.pos.x, dz = to.z - body.pos.z, d = Math.hypot(dx, dz);
    const wish = d > 0.2 ? { x: dx / d, z: dz / d } : { x: 0, z: 0 };
    sim.update(STEP, body.grounded ? body.on : null);
    body.step(STEP, wish, sim.world);
    if (!body.grounded) flying = true;
    if (flying && body.grounded) break;
    if (body.pos.y < WATER - DEEP) break;
  }
  return body;
}

test('every hop along the way can be made with a held jump, landing dry', () => {
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const a = ROUTE[i], b = ROUTE[i + 1], body = hop(a, b);
    const where = `hop ${i} → ${i + 1} (${b.kind} at ${(b.x ?? b.a[0]).toFixed(1)}, ${(b.z ?? b.a[1]).toFixed(1)})`;
    assert.ok(body.grounded, `${where}: still in the air`);
    assert.ok(body.pos.y > WATER - 0.25, `${where}: landed in the water (y ${body.pos.y.toFixed(2)})`);
    assert.ok(Math.abs(body.pos.y - b.top) < 0.4, `${where}: landed at y ${body.pos.y.toFixed(2)}, not on it (${b.top})`);
  }
});

test('the gaps are real: between the pieces the water is deep', () => {
  for (let i = 0; i < ROUTE.length - 1; i++) {
    const a = ROUTE[i], b = ROUTE[i + 1];
    if (a.kind !== 'disc' || b.kind !== 'disc') continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), gap = d - a.r - b.r;
    assert.ok(gap > 0.3, `pieces ${i} and ${i + 1} touch (gap ${gap.toFixed(2)})`);
    assert.ok(gap < 2.6, `pieces ${i} and ${i + 1} are too far apart for young players (gap ${gap.toFixed(2)})`);
    const t = (a.r + gap / 2) / d, mx = a.x + dx * t, mz = a.z + dz * t;
    assert.ok(groundAt(mx, mz) < WATER - DEEP, `you could wade between pieces ${i} and ${i + 1}`);
  }
});

test('a moss mat sinks while she stands on it, until the water is too deep, and floats back up', () => {
  const sim = new WispSim(), m = sim.mats[0];
  let t = 0;
  while (m.top > WATER - DEEP && t < 20) { sim.update(STEP, m); t += STEP; }
  assert.ok(t > 3 && t < 4.5, `sinks out of her depth in about 3½ seconds (took ${t.toFixed(2)})`);
  for (let k = 0; k < 6 / STEP; k++) sim.update(STEP, null);
  assert.equal(m.top, MAT.top);
  assert.ok(m.delta[1] === 0);
});

test('the bobbing stones rise out of the water and sink under it, in a wave towards the lantern', () => {
  const sim = new WispSim(), b = sim.bobbers;
  let up = 0, n = 0;
  for (let t = 0; t < BOB.period; t += STEP) { sim.update(STEP, null); n++; if (b[0].top > WATER + 0.1) up++; }
  assert.ok(up / n > 0.3 && up / n < 0.6, 'each is up out of the water for a good part of the time');
  assert.ok(Math.min(...[...Array(50)].map((_, k) => bobTop(0, (k / 50) * BOB.period))) < WATER - DEEP, 'and sinks deep under it');
  // Later stones rise later: the wave moves on towards the lantern.
  const peak = (i) => ((Math.PI / 2 + i * BOB.lag) / (Math.PI * 2)) * BOB.period;
  assert.ok(peak(1) > peak(0) && peak(3) > peak(2));
});

test('the start, the wisp\'s islands, the coins, the lantern and the secret ember', () => {
  const sim = new WispSim();
  assert.ok(Math.abs(groundAt(START.x, START.z) - ISLANDS[0].top) < 0.15, 'she starts on the wisps\' island');
  assert.ok(Math.abs(groundAt(LANTERN.x, LANTERN.z) - LANTERN.y) < 0.2, 'the lantern stands on the last island');
  for (let i = 0; i < ISLANDS.length; i++) {
    const w = wispSpot(i);
    assert.ok(Math.hypot(w.x - ISLANDS[i].x, w.z - ISLANDS[i].z) < ISLANDS[i].r - CATCH * 0.3, 'the wisp waits over its island');
  }
  assert.equal(COINS.length, 18);
  for (const c of COINS) {
    const bob = BOBBERS.find((b) => Math.hypot(c.x - b.x, c.z - b.z) < 0.1);
    const top = bob ? BOB.mid + BOB.amp : floorBelow(sim.world, c.x, c.z, c.y).y;
    assert.ok(Math.abs(c.y - 1 - top) < 0.2, `a coin at (${c.x.toFixed(1)}, ${c.z.toFixed(1)}) floats a jump above where she can stand`);
  }
  // The secret is out of reach without the Boots: higher than her best jump from the island.
  const jump = MOVE.jump ** 2 / (2 * MOVE.gravity);
  assert.ok(PILLAR.top - ISLANDS[6].top > jump + 0.6, 'the tall stone is out of reach for now');
  assert.ok(SECRET.y > PILLAR.top);
});

test('the wisp waits, and when she comes near flies over every piece of the way to the next island', async () => {
  const { Guide, LEGS } = await import('../src/wispWorld.js');
  const g = new Guide();
  for (let t = 0; t < 3; t += 0.05) g.update(0.05);
  assert.ok(g.waiting && Math.hypot(g.pos.x - ISLANDS[0].x, g.pos.z - ISLANDS[0].z) < 1);
  for (let i = 1; i < ISLANDS.length; i++) {
    assert.ok(g.go());
    let closest = LEGS[i].map(() => Infinity), t = 0;
    while (!g.waiting && t < 30) { g.update(1 / 60); t += 1 / 60; LEGS[i].forEach((p, k) => { closest[k] = Math.min(closest[k], Math.hypot(g.pos.x - p.x, g.pos.z - p.z)); }); }
    assert.ok(g.waiting, 'it gets there');
    assert.ok(t < 6, `in a few seconds (${t.toFixed(1)})`);
    assert.ok(closest.every((d) => d < 0.2), 'passing right over each piece');
    assert.equal(g.at, i);
  }
  assert.equal(g.go(), false, 'the lantern\'s island is the last');
});
