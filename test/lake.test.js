import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAP, W, START, FINISH, BANKS, COINS, STAIR, explore, fewestSlides, slide, LakeSim, centre, LAKE_WORLD, ROCK } from '../src/lakeWorld.js';

test('the lake map is a rectangle', () => {
  for (const row of MAP) assert.equal(row.length, W);
});

test('the far bank and every coin can be reached', () => {
  const e = explore();
  assert.ok(e.snow.has(`${FINISH.c},${FINISH.r}`), 'the great lantern can be reached');
  assert.equal(e.coins.size, COINS.length, 'every coin lies on some slide');
  assert.ok(e.water > 0, 'some slides end in open water');
});

test('each pond needs more slides than the one before', () => {
  const pts = [START, ...BANKS, FINISH], counts = [];
  for (let i = 0; i < pts.length - 1; i++) counts.push(fewestSlides(pts[i], pts[i + 1]));
  assert.equal(counts.length, 3);
  for (let i = 0; i < counts.length; i++) assert.ok(Number.isFinite(counts[i]) && counts[i] >= 3, `pond ${i + 1}: ${counts[i]}`);
  for (let i = 1; i < counts.length; i++) assert.ok(counts[i] > counts[i - 1], `pond ${i + 1} is harder: ${counts}`);
});

test('no pond can be crossed by sliding straight up from its bank', () => {
  const pts = [START, ...BANKS];
  for (const p of pts) for (let c = 1; c < W - 1; c++) {
    const s = slide(c, p.r - 1 + 1, 'N');
    if (s.how === 'snow') assert.ok(s.end[1] >= p.r - 1, `a straight slide from column ${c} crosses the pond above row ${p.r}`);
  }
});

test('the slide in the game stops where the puzzle says', () => {
  // Push off north from every square of the first bank: the sim and the solver agree.
  for (let c = 1; c < W - 1; c++) {
    const s = slide(c, START.r, 'N');
    const sim = new LakeSim(), m = centre(c, START.r);
    sim.on = true; sim.cell = [c, START.r]; sim.x = m.x; sim.z = m.z; sim.dir = null;
    if (!sim.aim('N')) continue;
    let ev = [];
    for (let i = 0; i < 2000 && sim.dir; i++) ev = ev.concat(sim.update(1 / 60));
    const end = centre(...s.end);
    assert.ok(Math.hypot(sim.x - end.x, sim.z - end.z) < 0.05, `column ${c}: ended at ${sim.x},${sim.z}, not ${end.x},${end.z}`);
    if (s.how === 'water') assert.ok(ev.some((e) => e.water));
  }
});

test('the rocks are too tall to jump, and the secret is four ledges up', () => {
  assert.ok(ROCK.high > 4.7);
  assert.equal(STAIR.ledges.length, 4);
  assert.ok(STAIR.secret.y > 4);
  assert.ok(LAKE_WORLD.solids.length > 100);
});
