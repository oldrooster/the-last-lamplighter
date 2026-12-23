import test from 'node:test';
import assert from 'node:assert/strict';
import mine from '../src/levels/runawayMine.js';
import cave from '../src/levels/rumblingCave.js';
import flume from '../src/levels/logFlume.js';
import { buildDash, DashSim, LANES, DUCK } from '../src/runner.js';
import { MOVE } from '../src/physics.js';
import { botDash } from './runner.test.js';

const quiet = (rows) => ({ ...mine, rows: rows.map(() => '...'), splits: [] });

test('the mine is a little faster again than the flume, and no row blocks all three tracks', () => {
  const sim = new DashSim(buildDash(mine));
  assert.ok(sim.cfg.speed > new DashSim(buildDash(flume)).cfg.speed);
  assert.equal(sim.cfg.chase, false);
  for (const r of mine.rows) {
    assert.equal(r.length, 3, r);
    assert.ok(/^[.oLTBPU]{3}$/.test(r), r);
    assert.ok(r.includes('.') || r.includes('o') || r.includes('B') || r.includes('L') || r.includes('P') || r.includes('U'), r);
    assert.ok(r.split('').filter((c) => c === 'T').length < 3, r);
    assert.ok(r.split('').filter((c) => c === 'o').length <= 1, r);
  }
});

test('a low beam knocks her only if she jumps into it', () => {
  const run = (jump) => {
    const sim = new DashSim(buildDash({ ...quiet(mine.rows), rows: ['.U.'], lead: 20, tail: 20 }));
    let hurt = 0;
    for (let k = 0; k < 120 * 6 && !sim.done; k++) {
      if (jump && Math.abs(sim.z + 20) < 3.5 && sim.grounded) sim.pressJump();
      if (sim.update(1 / 120).hurt) hurt++;
    }
    return hurt;
  };
  assert.equal(run(false), 0);
  assert.ok(run(true) > 0);
  assert.ok(DUCK > 0 && DUCK < 0.5);
});

test('on side tracks she can’t change track until they come back together, and none is blocked', () => {
  const dash = buildDash(mine), sim = new DashSim(dash);
  assert.ok(dash.splits.length >= 3, 'lots of side tracks');
  for (const [a, b] of mine.splits) {
    for (let i = a; i <= b; i++) assert.ok(!mine.rows[i].includes('T'), `row ${i} on a side track has a rock`);
  }
  const p = dash.splits[0];
  sim.z = p.from - 1;
  assert.ok(sim.locked);
  assert.equal(sim.move(1), false);
  assert.equal(sim.lane, 1);
  sim.z = p.to - 1;
  assert.ok(!sim.locked);
  assert.equal(sim.move(1), true);
});

test('the rails wind, and the side tracks swing apart', async () => {
  const { mineBend } = await import('../src/mine.js');
  const dash = buildDash(mine), bend = mineBend(dash);
  const xs = []; for (let z = -60; z > -dash.length; z -= 5) xs.push(bend(0, z)[0]);
  let turns = 0; for (let i = 2; i < xs.length; i++) if (Math.sign(xs[i] - xs[i - 1]) !== Math.sign(xs[i - 1] - xs[i - 2])) turns++;
  assert.ok(turns >= 6, `bends: ${turns}`);
  assert.ok(Math.max(...xs) - Math.min(...xs) > 10);
  const p = dash.splits[1], mid = (p.from + p.to) / 2;
  assert.ok(bend(LANES[2], mid)[0] - bend(LANES[0], mid)[0] > 2 * LANES[2] + 5);
});

test('a careful rider gets down the mine without a knock, and beats the target only on the steep drops', () => {
  const r = botDash(mine);
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.ok(r.time <= mine.parTime, JSON.stringify(r));
  const slow = botDash({ ...mine, rows: mine.rows.map((x) => x.replaceAll('B', '.')) }, { boosts: false });
  assert.ok(slow.done && slow.time > mine.parTime, JSON.stringify(slow));
});

test('a careful rider can collect every coin in the mine in one run', () => {
  const r = botDash(mine, { boosts: false, coins: true });
  assert.ok(r.done && r.hurt + r.fell + r.caught === 0, JSON.stringify(r));
  assert.equal(r.coins, r.total);
});

test('the mine’s secret ember takes the Boots: one jump falls short, two reach it', () => {
  const reach = (airJumps) => {
    const keep = MOVE.airJumps;
    MOVE.airJumps = airJumps;
    const sim = new DashSim(buildDash(quiet(mine.rows))), s = sim.dash.secret;
    sim.lane = LANES.indexOf(s.x);
    sim.x = s.x;
    sim.z = s.z + 4;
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
  // (the cave still has its boulder)
  assert.ok(new DashSim(buildDash(cave)).cfg.chase);
});
