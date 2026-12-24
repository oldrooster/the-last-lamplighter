// The Canyon Rapids: a three-lane raft run down the canyon's river, like the Log Flume, a little faster.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDash, DashSim, LANES } from '../src/runner.js';
import { MOVE } from '../src/physics.js';
import rapids from '../src/levels/canyonRapids.js';
import flume from '../src/levels/logFlume.js';
import { botDash } from './runner.test.js';

test('the rapids: every row is three lanes, one line of coins at most, never all rocks', () => {
  for (const row of rapids.rows) {
    assert.match(row, /^[.oLTBP]{3}$/);
    assert.ok(row.split('o').length <= 2, row);
    assert.ok([...row].some((c) => c !== 'T'), row);
  }
});

test('the rapids are a little faster and longer than the flume', () => {
  const sim = new DashSim(buildDash(rapids)), t = sim.dash.length / sim.cfg.speed;
  assert.ok(t > 60 && t < 75, `${t}`);
  const fl = new DashSim(buildDash(flume));
  assert.ok(sim.cfg.speed > fl.cfg.speed && sim.dash.length > fl.dash.length);
});

test('a careful rider finishes the rapids without a knock, and beats the target only on the chutes', () => {
  const r = botDash(rapids);
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.ok(r.time <= rapids.parTime, JSON.stringify(r));
  const slow = botDash({ ...rapids, rows: rapids.rows.map((x) => x.replaceAll('B', '.')) }, { boosts: false });
  assert.ok(slow.done && slow.time > rapids.parTime, JSON.stringify(slow));
});

test('a careful rider can collect every coin on the rapids in one run', () => {
  const r = botDash(rapids, { boosts: false, coins: true });
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.equal(r.coins, r.total);
});

// (its secret's perches: test/runPerches.test.js)
