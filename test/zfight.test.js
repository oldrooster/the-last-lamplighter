import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { findZFights } from '../src/zfight.js';
import { Batch } from '../src/build.js';
import { buildRock } from '../src/meadow.js';
import { GAMES, ARCH_IN, naturalEdge, angleOf, blockedAt } from '../src/zone.js';

test('the checker spots two boxes sharing a face, and ignores ones that are apart', () => {
  const b = new Batch();
  b.add(new THREE.BoxGeometry(2, 1, 1), '#ff0000', 0, 0, 0);
  b.add(new THREE.BoxGeometry(1, 0.5, 1), '#00ff00', 0, 0.25, 0); // same front, back and top faces
  assert.ok(findZFights(b.parts).length > 0);
  const c = new Batch();
  c.add(new THREE.BoxGeometry(2, 1, 1), '#ff0000', 0, 0, 0);
  c.add(new THREE.BoxGeometry(1, 0.5, 1.1), '#00ff00', 0, 0.3, 0); // pokes out a little everywhere
  assert.deepEqual(findZFights(c.parts), []);
});

test('no z-fighting in the cliffs or the cave mouth', () => {
  const fights = findZFights(buildRock().parts);
  assert.deepEqual(fights, [], `${fights.length} pairs of surfaces flicker, first at ${JSON.stringify(fights[0]?.at)}`);
});

test('no z-fighting anywhere: the Meadow, the Whispering Wood, the Rumbling Cave, the Old Mill, the Vine Swing, the Lantern Fen, the Tangled Jungle, the Misty Falls, the Badlands, the Echoing Canyon, the Gloomwood, the Log Flume, the Misty Ascent, the Hidden Grotto, the Runaway Mine, the Bell Tower, the Ferry Race and the Wisp Chase', async () => {
  // Just enough of a browser for the signs' canvases.
  globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }) }) }) };
  globalThis.window ??= { innerWidth: 1000 };
  // Check every Batch as it is turned into a mesh.
  const problems = [], mesh = Batch.prototype.mesh;
  Batch.prototype.mesh = function (...args) {
    const fights = findZFights(this.parts);
    if (fights.length) problems.push(`${fights.length} pair(s), first at ${fights[0].at.join(', ')} (${new Error().stack.split('\n')[2].trim()})`);
    return mesh.apply(this, args);
  };
  try {
    const { buildMeadow } = await import('../src/meadow.js');
    const { buildWood } = await import('../src/wood.js');
    const { buildCourse } = await import('../src/course.js');
    const { buildCave } = await import('../src/cave.js');
    const { buildDash } = await import('../src/runner.js');
    const wood = (await import('../src/levels/whisperingWood.js')).default, cave = (await import('../src/levels/rumblingCave.js')).default;
    buildMeadow();
    buildWood(buildCourse(wood));
    buildCave(buildDash(cave));
    const { buildMill } = await import('../src/mill.js');
    buildMill(buildCourse((await import('../src/levels/oldMill.js')).default));
    const { buildVines } = await import('../src/vineSwing.js');
    buildVines(buildCourse((await import('../src/levels/vineSwing.js')).default));
    const canopyCourse = buildCourse((await import('../src/levels/canopyWalk.js')).default);
    (await import('../src/canopyBridges.js')).bridgesView(buildVines(canopyCourse).scene, canopyCourse);
    (await import('../src/fen.js')).buildFen();
    (await import('../src/jungle.js')).buildJungle();
    (await import('../src/bellTower.js')).buildBellTower();
    (await import('../src/ferry.js')).buildFerry((await import('../src/ferryWorld.js')).buildRiver());
    (await import('../src/wisp.js')).buildWisp();
    (await import('../src/temple.js')).buildTempleView((await import('../src/templeWorld.js')).buildTemple());
    (await import('../src/falls.js')).buildFalls();
    (await import('../src/badlands.js')).buildBadlands();
    (await import('../src/canyon.js')).buildCanyon();
    (await import('../src/forest.js')).buildForest();
    (await import('../src/flume.js')).buildFlume(buildDash((await import('../src/levels/logFlume.js')).default));
    (await import('../src/mineSide.js')).buildMineSide((await import('../src/mineWorld.js')).buildMine((await import('../src/levels/runawayMine.js')).default));
    (await import('../src/ascent.js')).buildAscent(buildCourse((await import('../src/levels/mistyAscent.js')).default));
    (await import('../src/hoodoos.js')).buildHoodoos(buildCourse((await import('../src/levels/hoodooHop.js')).default));
    (await import('../src/storm.js')).buildStorm();
    (await import('../src/echo.js')).buildEcho();
    (await import('../src/maze.js')).buildMaze();
    (await import('../src/eelBoss.js')).buildEelBoss();
    (await import('../src/apeBoss.js')).buildApeBoss();
    (await import('../src/fogRun.js')).buildFogRun((await import('../src/runner.js')).buildDash((await import('../src/levels/fogChase.js')).default));
    (await import('../src/oak.js')).buildOak(buildCourse((await import('../src/levels/hollowOak.js')).default));
    (await import('../src/rapids.js')).buildRapids((await import('../src/runner.js')).buildDash((await import('../src/levels/canyonRapids.js')).default));
    {
      const dc = buildCourse((await import('../src/levels/cliffDwellings.js')).default);
      (await import('../src/canopyBridges.js')).bridgesView((await import('../src/dwellings.js')).buildDwellings(dc).scene, dc);
    }
    (await import('../src/grotto.js')).buildGrottoView((await import('../src/grottoWorld.js')).buildGrotto());
    // The mountains and the snowfields, and their games.
    const { buildHighland } = await import('../src/highland.js'), { MOUNTAIN, SNOW, VOLCANO } = await import('../src/highWorld.js');
    buildHighland(MOUNTAIN, { gateTo: 'snow', freedKey: 'bearFreed' });
    buildHighland(SNOW, { gateTo: 'volcano', freedKey: 'wolfFreed' });
    buildHighland(VOLCANO);
    for (const lv of ['windyRidge']) (await import('../src/hoodoos.js')).buildHoodoos(buildCourse((await import(`../src/levels/${lv}.js`)).default), 'granite');
    (await import('../src/ascent.js')).buildAscent(buildCourse((await import('../src/levels/goatPath.js')).default), 'granite');
    (await import('../src/ascent.js')).buildAscent(buildCourse((await import('../src/levels/frozenFalls.js')).default), 'ice');
    (await import('../src/trailRun.js')).buildTrailRun(buildDash((await import('../src/levels/rockslide.js')).default), 'rockslide');
    (await import('../src/slope.js')).buildSlope();
    (await import('../src/lake.js')).buildLake();
  } finally {
    Batch.prototype.mesh = mesh;
  }
  assert.deepEqual(problems, []);
});

test('the wood and cave archways stand at the edge, so Wren cannot get behind them', () => {
  for (const g of GAMES.filter((x) => x.id !== 'mill')) {
    const r = Math.hypot(g.x, g.z), edge = naturalEdge(angleOf(g.x, g.z)), all = new Set(GAMES.map((x) => x.id));
    assert.ok(Math.abs(edge - r - ARCH_IN) < 0.05, g.id);
    // Just behind the archway is already past the edge.
    assert.notEqual(blockedAt((g.x / r) * (r + 0.6), (g.z / r) * (r + 0.6), all), null, g.id);
  }
});
