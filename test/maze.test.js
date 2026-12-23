// The Thorn Maze: hedges, three lamp stones in dead ends, wraiths to slip past, the lantern in the
// middle. Real physics for the bot and the secret.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Body, MOVE } from '../src/physics.js';
import { MazeSim, GRID, LAMPS, WRAITHS, WRAITH, COINS, STACK, STEP, SECRET, LANTERN, START, PAR_TIME, at, blockOf, walkDist, open, wraithAt, keepInMaze } from '../src/mazeWorld.js';

const DT = 1 / 120;

test('the lamps, the column and the lantern can all be walked to, and the lamps are far apart', () => {
  for (const p of [...LAMPS, STACK, LANTERN]) assert.ok(walkDist(...blockOf(p.x, p.z)) < Infinity, JSON.stringify(p));
  for (let i = 0; i < LAMPS.length; i++) for (let j = i + 1; j < LAMPS.length; j++) assert.ok(Math.hypot(LAMPS[i].x - LAMPS[j].x, LAMPS[i].z - LAMPS[j].z) > 15);
  assert.ok(WRAITHS.length >= 8, `${WRAITHS.length} wraiths`);
  for (const c of COINS) assert.ok(open(c.x, c.z, 0.4), JSON.stringify(c));
  assert.ok(COINS.length >= 25);
  assert.ok(open(STEP.x, STEP.z, STEP.r));
});

test('a wraith is thick for a while, then thin long enough to slip past', () => {
  const w = WRAITHS[0];
  let thin = 0, best = 0;
  for (let t = 0; t < WRAITH.period * 2; t += DT) { if (wraithAt(w, t).thick < 0.5) best = Math.max(best, (thin += DT)); else thin = 0; }
  assert.ok(best > 1.6 && best < 2.6, `${best}`);
});

test('the hedges stop her, even with two jumps', () => {
  const sim = new MazeSim(), b = new Body(), keep = MOVE.airJumps;
  MOVE.airJumps = 1;
  const c = at(1, 1);
  b.place(c.x, 0.05, c.z);
  let jumps = 0;
  for (let t = 0; t < 3; t += DT) {
    if (b.grounded && jumps === 0) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && b.vel.y < 1) { b.releaseJump(); b.pressJump(); jumps = 2; }
    b.step(DT, { x: 0, z: -1 }, sim.world); // (north, into the outer hedge)
  }
  MOVE.airJumps = keep;
  assert.ok(b.pos.z > c.z - B2(), `${b.pos.z}`);
});
const B2 = () => 1.5;

/** The blocks to walk, from one block to another (breadth first). */
function route(from, to) {
  const key = (p) => p.join(','), prev = new Map([[key(from), null]]), q = [from];
  while (q.length) {
    const p = q.shift();
    if (key(p) === key(to)) break;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = [p[0] + dx, p[1] + dy];
      if (GRID[n[1]]?.[n[0]] === '.' && !prev.has(key(n))) { prev.set(key(n), p); q.push(n); }
    }
  }
  const out = [];
  for (let p = to; p; p = prev.get(key(p))) out.unshift(p);
  return out;
}

test('a bot lights the three lamp stones, slipping past every wraith, then the lantern, inside the target time', () => {
  const sim = new MazeSim(), b = new Body(), log = { hurt: 0 };
  b.place(START.x, 0.05, START.z);
  let time = 0;
  const tick = (wish) => { b.step(DT, wish, sim.world); keepInMaze(b.pos, b.vel); const e = sim.update(DT, b); if (e.hurt) log.hurt++; time += DT; return e; };
  const walk = (x, z, near = 0.35, stop = () => false) => {
    for (let t = 0; t < 10; t += DT) {
      const dx = x - b.pos.x, dz = z - b.pos.z, d = Math.hypot(dx, dz);
      if (d < near || stop()) return;
      tick({ x: dx / Math.max(d, 1), z: dz / Math.max(d, 1) });
    }
    assert.fail(`stuck going to ${x}, ${z} from ${JSON.stringify(b.pos)}`);
  };
  const home = new Map(WRAITHS.map((w) => [`${w.gx},${w.gy}`, w]));
  let here = blockOf(START.x, START.z);
  here = [here[0], Math.min(here[1], GRID.length - 1)];
  walk(at(...here).x, at(...here).z);
  const goTo = (target, stop) => {
    const path = route(here, target);
    for (let i = 1; i < path.length; i++) {
      const w = home.get(path[i].join(','));
      if (w) {
        // Wait for it to thin, then straight on through, past it.
        while (!(wraithAt(w, sim.t).thick < 0.5 && wraithAt(w, sim.t + 0.25).thick < 0.5 && wraithAt(w, sim.t - 0.1).thick >= 0.5)) tick({ x: 0, z: 0 });
        const p = at(...path[i]);
        walk(p.x, p.z, 1.0);
        continue;
      }
      const p = at(...path[i]);
      walk(p.x, p.z, i === path.length - 1 ? 0.35 : 0.9, stop);
      if (stop()) break;
    }
    here = target;
  };
  // The nearest dark lamp each time.
  const left = [...LAMPS];
  while (left.length) {
    left.sort((a, c) => route(here, [a.gx, a.gy]).length - route(here, [c.gx, c.gy]).length);
    const l = left.shift();
    goTo([l.gx, l.gy], () => sim.lit.includes(l.i));
    assert.ok(sim.lit.includes(l.i), `lamp ${l.i} not lit`);
    here = blockOf(b.pos.x, b.pos.z);
  }
  goTo(blockOf(LANTERN.x, LANTERN.z), () => Math.hypot(b.pos.x - LANTERN.x, b.pos.z - LANTERN.z) < 2);
  assert.ok(sim.allLit);
  assert.equal(log.hurt, 0, 'touched a thick wraith');
  assert.ok(time < PAR_TIME * 0.8, `${time.toFixed(1)} s`);
  console.log(`  bot finished the Thorn Maze in ${time.toFixed(1)} s (target ${PAR_TIME} s)`);
});

function climb(double) {
  MOVE.airJumps = double ? 1 : 0;
  const sim = new MazeSim(), b = new Body(), dx = STACK.x - STEP.x, dz = STACK.z - STEP.z, l = Math.hypot(dx, dz);
  b.place(STEP.x - (dx / l) * 0.3, STEP.top + 0.05, STEP.z - (dz / l) * 0.3);
  for (let t = 0; t < 0.2; t += DT) b.step(DT, { x: 0, z: 0 }, sim.world);
  let jumps = 0;
  for (let t = 0; t < 3; t += DT) {
    if (jumps === 0 && b.grounded) { b.pressJump(); jumps = 1; }
    else if (jumps === 1 && !b.grounded && b.vel.y < 1.5) { b.releaseJump(); b.pressJump(); jumps = 2; }
    const over = Math.hypot(b.pos.x - STACK.x, b.pos.z - STACK.z) < STACK.r * 0.6;
    b.step(DT, over ? { x: 0, z: 0 } : { x: dx / l, z: dz / l }, sim.world);
    if (jumps && b.grounded && t > 0.3) break;
  }
  MOVE.airJumps = 0;
  return b.grounded && Math.abs(b.pos.y - STACK.top) < 0.12;
}

test('the secret is up on a column of rock in a dead end: one jump from the step falls short, two get there', () => {
  assert.equal(climb(false), false);
  assert.equal(climb(true), true);
  assert.ok(SECRET.y > STACK.top);
});
