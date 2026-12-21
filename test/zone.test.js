import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, GATE, blockedAt, fogLifted, gamesDone, keepInside, naturalEdge } from '../src/zone.js';

const none = new Set(), wood = new Set(['wood']), all = new Set(GAMES.map((g) => g.id));

test('at the start, every archway and the gate can be reached', () => {
  for (const g of GAMES) assert.equal(blockedAt(g.x * 0.98, g.z * 0.98, none), null, g.id);
  assert.equal(blockedAt(GATE.x, GATE.z + 2.6, none), null);
  assert.equal(blockedAt(4.4, 12, none), null); // where Wren starts
  assert.equal(blockedAt(7, 17, none), null); // in front of the cottage
});

test('the cliff behind the cottage is lost in the fog at first, and never climbable', () => {
  assert.equal(blockedAt(7, 34, none), 'fog');
  assert.equal(blockedAt(7, 34, all), null); // reachable once the fog lifts...
  assert.equal(blockedAt(7, 40, all), 'cliff'); // ...but the cliff itself is the end
});

test('finishing the wood clears the fog near it, but the trees still hold her in', () => {
  assert.equal(blockedAt(-31, -17, none), 'fog');
  assert.equal(blockedAt(-31, -17, wood), null);
  assert.equal(blockedAt(-42, -5, wood), 'trees');
  assert.equal(blockedAt(30, 20, wood), 'fog'); // the far side is still foggy
});

test('the fog lifts only when all three games are done', () => {
  assert.ok(!fogLifted(wood));
  assert.ok(fogLifted(all));
  assert.deepEqual([...gamesDone({ embers: { wood: { finish: true }, mill: {} } })], ['wood']);
});

test('the edge is a wall she slides along, not one she sticks to', () => {
  const all = new Set(GAMES.map((g) => g.id)); // fog lifted: the cliffs in the east are the edge
  const edge = naturalEdge(0), p = { x: edge + 0.3, z: 0 }, v = { x: 5, z: 4 };
  assert.ok(keepInside(p, v, all));
  assert.ok(Math.hypot(p.x, p.z) < edge && Math.hypot(p.x, p.z) > edge - 0.05, 'put back on the edge');
  assert.ok(Math.abs(v.x) < 1e-9 && v.z === 4, 'speed into the wall is gone, speed along it is kept');
  const q = { x: 10, z: 0 }, w = { x: 5, z: 4 };
  assert.equal(keepInside(q, w, all), null);
  assert.deepEqual([q, w], [{ x: 10, z: 0 }, { x: 5, z: 4 }]);
});
