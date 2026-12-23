import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDash, DashSim, LANES, DASH } from '../src/runner.js';
import { jumpHeight } from '../src/physics.js';
import cave from '../src/levels/rumblingCave.js';

test('every row is three lanes, and never fully blocked by rocks', () => {
  for (const row of cave.rows) {
    assert.match(row, /^[.oLTBP]{3}$/);
    assert.ok(row.split('o').length <= 2, `${row}: coins side by side can't all be collected`);
    assert.ok(row.includes('T') ? [...row].some((c) => c !== 'T') : true, row);
  }
});

test('about a minute of running, at normal speed', () => {
  const dash = buildDash(cave), t = dash.length / DASH.speed;
  assert.ok(t > 55 && t < 65, `${t}`);
  assert.ok(cave.parTime < t - 5, 'the fast ember needs boost pads');
});

test('the secret ember is out of reach for now', () => {
  assert.ok(jumpHeight(1) + 1.2 < cave.secret.height);
});

/**
 * Plays the cave like a careful player who knows it well: plans a lane for every row
 * (never a rock; coins or boosts if it is after them; as few moves as possible), moves
 * there just after clearing the row before, and jumps logs and holes.
 */
export function botDash(level, { boosts = true, coins = false } = {}) {
  const dash = buildDash(level), sim = new DashSim(dash), dt = 1 / 120, log = { hurt: 0, fell: 0, caught: 0, coins: 0 };
  const rows = level.rows, at = (i) => -(level.lead + i * level.spacing);
  const value = (ch) => (ch === 'T' ? -1e9 : 0) + (coins && ch === 'o' ? 10 : 0) + (boosts && ch === 'B' ? 10 : 0) - (ch === 'P' ? 1 : 0) - (ch === 'L' ? 0.5 : 0);
  // Best total from each row and lane to the end, then follow it from the middle lane.
  const best = rows.map(() => [0, 0, 0]);
  // (on side tracks, rows a to b, she stays on the track she took into row a)
  const stuck = (i) => (level.splits ?? []).some(([a, b]) => i >= a && i <= b);
  const step = (i, l) => [0, 1, 2].filter((n) => !stuck(i + 1) || n === l).map((n) => best[i + 1][n] - 0.2 * Math.abs(n - l));
  for (let i = rows.length - 1; i >= 0; i--) {
    for (let l = 0; l < 3; l++) best[i][l] = value(rows[i][l]) + (i + 1 < rows.length ? Math.max(...step(i, l)) : 0);
  }
  const plan = [];
  let prev = 1;
  for (let i = 0; i < rows.length; i++) {
    if (!(i > 0 && stuck(i))) prev = [0, 1, 2].reduce((b, n) => (best[i][n] - 0.2 * Math.abs(n - prev) > best[i][b] - 0.2 * Math.abs(b - prev) ? n : b), prev === undefined ? 1 : prev);
    plan.push(prev);
  }
  const laneOf = (x) => LANES.reduce((b, l, i) => (Math.abs(l - x) < Math.abs(LANES[b] - x) ? i : b), 0);
  const ahead = (lane, from, to) => dash.things.filter((t) => t.lane === lane && t.near < sim.z - from && t.near > sim.z - to);
  let moveWait = 0;
  while (!sim.done && sim.time < 200) {
    moveWait -= dt;
    // The next row not yet fully passed, and its planned lane.
    let i = 0;
    while (i < rows.length && at(i) - 2 > sim.z) i++;
    const target = i < rows.length ? plan[i] : sim.lane;
    if (target !== sim.lane && moveWait <= 0) { sim.move(Math.sign(target - sim.lane)); moveWait = 0.06; }
    if (sim.grounded && ahead(laneOf(sim.x), 0, 1.3 + sim.speed * 0.08).some((t) => t.kind === 'L' || t.kind === 'P')) sim.pressJump();
    const e = sim.update(dt);
    if (e.hurt) log.hurt++;
    if (e.fell) log.fell++;
    if (e.caught) log.caught++;
    log.coins += e.coin?.length ?? 0;
  }
  return { time: sim.time, done: sim.done, ...log, total: dash.coins.length };
}

test('a careful player can finish without a knock, and beat par with boosts', () => {
  const r = botDash(cave);
  assert.ok(r.done, JSON.stringify(r));
  assert.equal(r.hurt + r.fell + r.caught, 0, JSON.stringify(r));
  assert.ok(r.time <= cave.parTime, JSON.stringify(r));
  const slow = botDash({ ...cave, rows: cave.rows.map((r) => r.replaceAll('B', '.')) }, { boosts: false });
  assert.ok(slow.done && slow.time > cave.parTime, JSON.stringify(slow));
});

test('a careful player can collect every coin in one run', () => {
  const r = botDash(cave, { boosts: false, coins: true });
  assert.ok(r.done, JSON.stringify(r));
  assert.equal(r.hurt + r.fell + r.caught, 0, JSON.stringify(r));
  assert.equal(r.coins, r.total, JSON.stringify(r));
});

test('knocks slow her down and let the boulder close in', () => {
  const sim = new DashSim(buildDash({ ...cave, rows: ['TTT'.replace('TTT', '.T.'), '...'] }));
  for (let i = 0; i < 600 && !sim.done; i++) sim.update(1 / 120);
  assert.ok(sim.gap < DASH.gap, `${sim.gap}`);
});

test('the boulder always catches her when it reaches her, even just after a knock', () => {
  const sim = new DashSim(buildDash(cave));
  sim.update(1 / 120);
  sim.knock();
  sim.boulder = DASH.caught + 0.01;
  sim.stumble = 1; // she is slowed, so it closes in
  let e = {};
  for (let i = 0; i < 120 && !e.caught; i++) e = sim.update(1 / 120);
  assert.ok(e.caught && sim.done);
});
