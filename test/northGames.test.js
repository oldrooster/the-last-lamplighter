// The Mountains' and the Snowfields' games: the Goat Path, the Rockslide, the Windy Ridge, the Sled
// Run and the Frozen Falls (the Frozen Lake has its own: test/lake.test.js). Each can be finished
// by a careful bot with the real physics, each a little harder than the last land's, and each has
// its secret up four ledges the Boots reach.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCourse } from '../src/course.js';
import { buildDash, DashSim } from '../src/runner.js';
import { botRun } from './bot.test.js';
import { botDash } from './runner.test.js';
import goat from '../src/levels/goatPath.js';
import ridge from '../src/levels/windyRidge.js';
import icefall from '../src/levels/frozenFalls.js';
import rockslide from '../src/levels/rockslide.js';
import chase from '../src/levels/fogChase.js';

for (const [lvl, boots] of [[goat, true], [ridge, false], [icefall, true]]) {
  test(`${lvl.name}: a careful bot climbs it all, well inside the target`, () => {
    const r = botRun(lvl, 300, { boots });
    assert.ok(r.finished, JSON.stringify(r));
    assert.ok(r.t < lvl.parTime * 0.8, `bot took ${r.t.toFixed(1)} s, target is ${lvl.parTime} s`);
  });
  test(`${lvl.name}: hazards of every kind, and its secret four ledges up`, () => {
    const c = buildCourse(lvl);
    assert.ok(c.logs.length >= 3 && c.solids.filter((s) => s.crumble).length >= 5 && c.checkpoints.length >= 5, JSON.stringify({ logs: c.logs.length, cp: c.checkpoints.length }));
    // (high above the way, near where it is: up the ledges; on the side-on climb, round a column and up)
    const way = c.spine.filter((p) => Math.hypot(p.x - c.secret.x, p.z - c.secret.z) < 8 && Math.abs(p.y - c.secret.y) < 20);
    if (!lvl.side) assert.ok(way.length && c.secret.y - 1 - Math.min(...way.map((p) => p.y)) > 7, 'the secret is high up');
    else assert.ok(c.secret.behindWater, 'round the far side of a column, out of sight');
  });
}
test('the Goat Path: fog goats pace its ledges, and one butts her back the way she came', async () => {
  const { CourseSim } = await import('../src/course.js'), { Body } = await import('../src/physics.js');
  const c = buildCourse(goat), sim = new CourseSim(c);
  assert.ok(c.monkeys.filter((m) => m.kind === 'prowl').length >= 4, 'goats');
  const m = c.monkeys[0], at = sim.monkeyOf(m), b = new Body();
  b.place(at.x, at.y + 0.05, at.z);
  const hit = sim.hazardAt(b);
  assert.ok(hit, 'touching a goat');
  const [bx, bz] = [Math.sin(m.f.yaw), Math.cos(m.f.yaw)];
  assert.ok(hit.dx * bx + hit.dz * bz > 0.9, 'knocked back down the way she came');
  b.place(at.x, at.y + 1.2, at.z);
  assert.ok(!sim.hazardAt(b), 'jumping over it');
});
test('the Windy Ridge has gusts all along it, and the Frozen Falls snow blowing off its top', () => {
  assert.ok(buildCourse(ridge).sprays.length >= 3, `${buildCourse(ridge).sprays.length}`);
  assert.ok(buildCourse(icefall).sprays.length >= 3, `${buildCourse(icefall).sprays.length}`);
});

test('the Rockslide: seen from the side, all downhill, and a careful runner keeps ahead of the slide', () => {
  const c = buildCourse(rockslide);
  assert.ok(c.side && !c.zig && rockslide.chase, 'side-on, with a chaser');
  assert.ok(c.finish.y < -15, `it runs ${-c.finish.y} m down`);
  for (let i = 1; i < c.spine.length; i++) assert.ok(c.spine[i].y <= c.spine[i - 1].y + 0.01, 'never uphill');
  assert.ok(rockslide.chase.speed < 6.5 && rockslide.chase.end < 6.5, 'slower than she runs');
  const r = botRun(rockslide, 200, { boots: true });
  assert.ok(r.finished, JSON.stringify(r));
  assert.ok(r.closest < 10.5, `the slide never comes near: ${r.closest}`);
  assert.ok(r.t < rockslide.parTime, `bot took ${r.t.toFixed(1)} s, target is ${rockslide.parTime} s`);
  // Standing still for a few seconds lets it catch her.
  const lead = rockslide.chase.lead;
  assert.ok(lead / rockslide.chase.speed < 3, 'it catches her if she waits');
});

test('the Rockslide: the slide keeps right on her heels, and rocks drop onto the way with warning', async () => {
  const { chaseSpeed, Drops, DROP } = await import('../src/course.js');
  const c = buildCourse(rockslide), ch = rockslide.chase;
  // Far behind her, it rushes up; close behind, it comes on at its own pace.
  assert.ok(chaseSpeed(ch, 0, 30, c.finish.dist) > 10 && chaseSpeed(ch, 0, 5, c.finish.dist) === ch.speed);
  // Stand still: a rock lands near her soon enough; every rock lands on firm ground on the way,
  // ahead of her, with its shadow showing for at least a second first.
  const drops = new Drops(c, rockslide.drops), landed = [];
  let herD = 20;
  const pos = { x: 0, y: -999, z: 0 };
  for (let t = 0; t < 60; t += 1 / 60) {
    herD = Math.min(c.finish.dist - 30, herD + 3.2 / 60);
    const before = drops.rocks.filter((r) => !r.landed);
    drops.update(1 / 60, herD, pos);
    for (const r of before) if (r.landed) landed.push(r);
  }
  assert.ok(landed.length >= 15, `${landed.length} rocks`);
  assert.ok(rockslide.drops.warn >= 1.1 && DROP.height >= 10);
  for (const r of landed) {
    const near = c.solids.find((s) => !s.crumble && Math.abs((s.kind === 'cyl' ? s.top : s.max[1]) - r.ground) < 0.01);
    assert.ok(near, 'on firm ground');
  }
  // Under one when it lands: a hit.
  const d2 = new Drops(c, rockslide.drops);
  let hit = null;
  for (let t = 0; t < 10 && !hit; t += 1 / 60) {
    const r = d2.rocks.find((q) => !q.landed);
    hit = d2.update(1 / 60, 20, r ? { x: r.x, y: r.ground, z: r.z } : pos);
  }
  assert.ok(hit, 'a rock landing on her hits her');
});
