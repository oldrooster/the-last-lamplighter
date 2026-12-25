import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse, lavaY } from '../src/course.js';
import { botRun } from './bot.test.js';
import lava from '../src/levels/risingLava.js';
import cinders from '../src/levels/cinderCrossing.js';
import { FOGWIND, DUST } from '../src/stormWorld.js';
import { VOLCANO } from '../src/highWorld.js';

test('the Volcano has its three games, all ready', () => {
  assert.deepEqual(VOLCANO.GAMES.map((g) => g.id), ['lava', 'cinders', 'fogwind']);
  assert.ok(VOLCANO.GAMES.every((g) => g.ready));
});

test('the Rising Lava: a zig-zag climb seen from the side, and the lava comes up after her', () => {
  const c = buildCourse(lava);
  assert.ok(c.side && c.zig && lava.chase.rise);
  assert.ok(c.finish.y > 30, `it climbs ${c.finish.y} m`);
  // (the lava comes up as it goes along: never higher than the way at that point)
  for (let d = 0; d < c.finish.dist; d += 5) assert.ok(lavaY(c, d) < lavaY(c, d + 20) + 0.01);
  const r = botRun(lava, 200, { boots: true });
  assert.ok(r.finished, JSON.stringify(r));
  assert.ok(r.t < lava.parTime, `bot took ${r.t.toFixed(1)} s, target is ${lava.parTime} s`);
  assert.ok(r.closest > 0.5 && r.closest < 5, `how near the lava came: ${r.closest}`);
});

test('the Cinder Crossing: a careful runner gets across, without the Boots', () => {
  const r = botRun(cinders, 200, { boots: false });
  assert.ok(r.finished, JSON.stringify(r));
  assert.ok(r.t < cinders.parTime, `bot took ${r.t.toFixed(1)} s, target is ${cinders.parTime} s`);
});

test('the Fog Wind: the fog blows down the way, and the shelter is on each rock’s south side', () => {
  assert.ok(FOGWIND.WIND.z > 0.9, 'from the north');
  for (const r of FOGWIND.ROCKS) {
    assert.ok(FOGWIND.sheltered(r.x, r.z + r.r + 1), 'out of it just south of a rock');
    assert.ok(!FOGWIND.sheltered(r.x, r.z - r.r - 1), 'in it on the north side');
  }
  // Every fire bowl is on the way, and nothing hot is near it, or near a coin.
  for (const b of FOGWIND.BEACONS) assert.ok(FOGWIND.nearRoute(b.x, b.z).d < 0.01);
  for (const c of FOGWIND.COINS) assert.ok(!FOGWIND.CACTI.some((k) => Math.hypot(k.x - c.x, k.z - c.z) < 1.5));
  assert.ok(FOGWIND.CACTI.length > 20 && FOGWIND.COINS.length > 20);
  assert.ok(FOGWIND.BEACONS.length > DUST.BEACONS.length && FOGWIND.LANTERN.z < DUST.LANTERN.z, 'a little longer than the Dust Storm');
  assert.equal(FOGWIND.STAIR.ledges.length, 4);
});
