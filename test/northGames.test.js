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

for (const lvl of [rockslide]) {
  test(`${lvl.name}: every row is three lanes, one line of coins at most, never all blocked`, () => {
    for (const row of lvl.rows) {
      assert.match(row, /^[.oLTBPU]{3}$/);
      assert.ok(row.split('o').length <= 2, row);
      assert.ok([...row].some((c) => c !== 'T'), row);
    }
  });
  test(`${lvl.name}: a careful runner gets down without a knock, and beats the target only with the boosts`, () => {
    const r = botDash(lvl);
    assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
    assert.ok(r.time <= lvl.parTime, JSON.stringify(r));
    const slow = botDash({ ...lvl, rows: lvl.rows.map((x) => x.replaceAll('B', '.')) }, { boosts: false });
    assert.ok(slow.done && slow.caught === 0 && slow.time > lvl.parTime, JSON.stringify(slow));
  });
  test(`${lvl.name}: a careful runner can collect every coin in one run`, () => {
    const r = botDash(lvl, { boosts: false, coins: true });
    assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
    assert.equal(r.coins, r.total);
  });
}
test('the Rockslide is faster and longer than the Fog Chase, and the rocks do chase', () => {
  const r = new DashSim(buildDash(rockslide)), c = new DashSim(buildDash(chase));
  assert.ok(r.cfg.speed > c.cfg.speed && r.dash.length > c.dash.length && r.cfg.chase);
});
