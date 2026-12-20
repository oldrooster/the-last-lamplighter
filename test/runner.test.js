import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildDash, DashSim, LANES, DASH } from '../src/runner.js';
import { jumpHeight } from '../src/physics.js';
import cave from '../src/levels/rumblingCave.js';

test('every row is three lanes, and never fully blocked by rocks', () => {
  for (const row of cave.rows) {
    assert.match(row, /^[.oLTBP]{3}$/);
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

/** Plays the cave like a careful player: picks clear lanes, jumps logs and holes, takes boosts. */
export function botDash(level, { boosts = true } = {}) {
  const dash = buildDash(level), sim = new DashSim(dash), dt = 1 / 120, log = { hurt: 0, fell: 0, caught: 0, coins: 0 };
  const laneOf = (x) => LANES.reduce((b, l, i) => (Math.abs(l - x) < Math.abs(LANES[b] - x) ? i : b), 0);
  const ahead = (lane, from, to) => dash.things.filter((t) => t.lane === lane && t.near < sim.z - from && t.near > sim.z - to);
  const blocked = (lane, from, to) => ahead(lane, from, to).some((t) => t.kind === 'T' || t.kind === 'P');
  let moveWait = 0;
  while (!sim.done && sim.time < 200) {
    moveWait -= dt;
    const here = laneOf(sim.x);
    if (moveWait <= 0 && Math.abs(sim.x - LANES[sim.lane]) < 0.05) {
      const look = 3 + sim.speed * 0.9;
      const score = (lane) => {
        const first = ahead(lane, -1.2, 30).find((t) => t.kind === 'T' || t.kind === 'P');
        let s = first ? (sim.z - first.near) : 40;
        if (boosts && ahead(lane, 0, look + 4).some((t) => t.kind === 'B')) s += 15;
        return s;
      };
      if (blocked(here, -1.2, look) || (boosts && score(here) < 40)) {
        let best = here;
        for (const n of [0, 1, 2]) if (score(n) > score(best) + 0.5 || (score(n) > score(best) - 0.5 && Math.abs(n - here) < Math.abs(best - here))) best = n;
        const n = here + Math.sign(best - here);
        // Head towards the best lane, but don't step into a rock right beside her.
        const rock = dash.things.some((t) => t.lane === n && t.kind === 'T' && t.near > sim.z - 1.5 && t.far < sim.z + 1);
        if (best !== here && !rock) { sim.move(n - here); moveWait = 0.05; }
      }
    }
    const jumpable = ahead(laneOf(sim.x), 0, 1.3 + sim.speed * 0.08).some((t) => t.kind === 'L' || t.kind === 'P');
    if (jumpable && sim.grounded) sim.pressJump();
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

test('knocks slow her down and let the boulder close in', () => {
  const sim = new DashSim(buildDash({ ...cave, rows: ['TTT'.replace('TTT', '.T.'), '...'] }));
  for (let i = 0; i < 600 && !sim.done; i++) sim.update(1 / 120);
  assert.ok(sim.gap < DASH.gap, `${sim.gap}`);
});
