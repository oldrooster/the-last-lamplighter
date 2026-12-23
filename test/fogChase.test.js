// The Fog Chase: a three-lane run through the Gloomwood, the fog rolling after her.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDash, DashSim, LANES, DASH } from '../src/runner.js';
import { MOVE } from '../src/physics.js';
import chase from '../src/levels/fogChase.js';
import cave from '../src/levels/rumblingCave.js';
import { botDash } from './runner.test.js';

test('the chase: every row is three lanes, one line of coins at most, never all trunks', () => {
  for (const row of chase.rows) {
    assert.match(row, /^[.oLTBPU]{3}$/);
    assert.ok(row.split('o').length <= 2, row);
    assert.ok([...row].some((c) => c !== 'T'), row);
  }
});

test('the chase is faster and longer than the cave, and the fog does chase', () => {
  const sim = new DashSim(buildDash(chase)), t = sim.dash.length / sim.cfg.speed, c = new DashSim(buildDash(cave));
  assert.ok(t > 60 && t < 75, `${t}`);
  assert.ok(sim.cfg.speed > c.cfg.speed && sim.dash.length > c.dash.length && sim.cfg.chase);
});

test('a careful runner outruns the fog, without a knock, and beats the target only with the toadstools', () => {
  const r = botDash(chase);
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.ok(r.time <= chase.parTime, JSON.stringify(r));
  const slow = botDash({ ...chase, rows: chase.rows.map((x) => x.replaceAll('B', '.')) }, { boosts: false });
  assert.ok(slow.done && slow.caught === 0 && slow.time > chase.parTime, JSON.stringify(slow));
});

test('a careful runner can collect every coin in one run', () => {
  const r = botDash(chase, { boosts: false, coins: true });
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.equal(r.coins, r.total);
});

test('two knocks close together and the fog catches her', () => {
  const sim = new DashSim(buildDash({ ...chase, rows: chase.rows.map(() => '...') }));
  for (let t = 0; t < 2; t += 1 / 120) sim.update(1 / 120);
  let e = {};
  for (let k = 0; k < 2; k++) { sim.knock(); sim.safe = 0; for (let t = 0; t < 1.2 && !e.caught; t += 1 / 120) e = sim.update(1 / 120); }
  for (let t = 0; t < 3 && !e.caught; t += 1 / 120) { if (sim.stumble <= 0) { sim.knock(); sim.safe = 0; } e = sim.update(1 / 120); }
  assert.ok(e.caught, JSON.stringify({ gap: sim.gap }));
  assert.ok(DASH.caught > 0);
});

test('the chase’s secret ember takes the Boots: one jump falls short, two reach it', () => {
  const reach = (airJumps) => {
    const keep = MOVE.airJumps;
    MOVE.airJumps = airJumps;
    const sim = new DashSim(buildDash({ ...chase, rows: chase.rows.map(() => '...') })), s = sim.dash.secret;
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
    return top + 0.7 + 1 > s.y;
  };
  assert.equal(reach(0), false);
  assert.equal(reach(1), true);
});
