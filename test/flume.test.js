// The Log Flume: a three-lane run down the river, like the Rumbling Cave, a little faster.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDash, DashSim, LANES } from '../src/runner.js';
import { MOVE } from '../src/physics.js';
import flume from '../src/levels/logFlume.js';
import cave from '../src/levels/rumblingCave.js';
import { botDash } from './runner.test.js';

test('the flume: every row is three lanes, one line of coins at most, never all rocks', () => {
  for (const row of flume.rows) {
    assert.match(row, /^[.oLTBP]{3}$/);
    assert.ok(row.split('o').length <= 2, row);
    assert.ok([...row].some((c) => c !== 'T'), row);
  }
});

test('the flume is about a minute on the water, and a little faster than the cave', () => {
  const sim = new DashSim(buildDash(flume)), t = sim.dash.length / sim.cfg.speed;
  assert.ok(t > 55 && t < 70, `${t}`);
  assert.ok(sim.cfg.speed > new DashSim(buildDash(cave)).cfg.speed);
});

test('a careful rider finishes the flume without a knock, and beats the target only on the chutes', () => {
  const r = botDash(flume);
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.ok(r.time <= flume.parTime, JSON.stringify(r));
  const slow = botDash({ ...flume, rows: flume.rows.map((x) => x.replaceAll('B', '.')) }, { boosts: false });
  assert.ok(slow.done && slow.time > flume.parTime, JSON.stringify(slow));
});

test('a careful rider can collect every coin on the flume in one run', () => {
  const r = botDash(flume, { boosts: false, coins: true });
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.equal(r.coins, r.total);
});

test('the flume’s secret ember takes the Boots: one jump falls short, two reach it', () => {
  const reach = (airJumps) => {
    const keep = MOVE.airJumps;
    MOVE.airJumps = airJumps;
    const sim = new DashSim(buildDash({ ...flume, rows: flume.rows.map(() => '...') })), s = sim.dash.secret;
    sim.lane = LANES.indexOf(s.x);
    sim.x = s.x;
    sim.z = s.z + 4;
    sim.boulder = 99;
    let top = 0, pressed = 0;
    for (let t = 0; t < 1.5; t += 1 / 120) {
      if (pressed === 0) { sim.pressJump(); pressed = 1; }
      if (pressed === 1 && sim.vy < 1 && !sim.grounded) { sim.pressJump(); pressed = 2; }
      sim.update(1 / 120);
      top = Math.max(top, sim.y);
    }
    MOVE.airJumps = keep;
    return top + 0.7 + 1 > s.y; // (a coin or ember is caught within 1 m of her middle)
  };
  assert.equal(reach(0), false);
  assert.equal(reach(1), true);
});

test('nothing chases her down the river: sitting still on the log, she is never caught, only knocked', () => {
  const sim = new DashSim(buildDash(flume));
  let caught = 0, knocks = 0;
  for (let k = 0; k < 120 * 200 && !sim.done; k++) {
    const e = sim.update(1 / 120, {});
    if (e.caught) caught++;
    if (e.hurt || e.fell) knocks++;
  }
  assert.equal(caught, 0);
  assert.ok(knocks > 0, 'she should hit something, sitting still');
  // (the cave's boulder still chases)
  assert.ok(new DashSim(buildDash(cave)).cfg.chase);
});
